import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { doctor, printReport } from "./doctor.mjs";
import {
  findProject,
  installable,
  library,
  readEnv,
  readJson,
  requiredPeers,
  URL_VARIABLE,
  UserError,
} from "./project.mjs";

const ICONS = "@react-native-vector-icons/ionicons";
const SERVER_TEMPLATE = fileURLToPath(
  new URL("./templates/server", import.meta.url),
);

export async function init(project, { url, server, "no-install": noInstall }) {
  if (!project.usesExpo) {
    throw new UserError(
      "Ajora uses Expo modules, and this app has none yet. Run\n\n" +
        "  npx install-expo-modules@latest\n\nand then this command again.",
    );
  }
  if (url && !URL.canParse(url)) {
    throw new UserError(`"${url}" is not a complete address, like https://example.com/api/ajora`);
  }

  const log = (message) => console.log(`✓ ${message}`);
  const install = packagesToInstall(project);
  if (install.length > 0 && !noInstall) {
    run(project.root, "npx", ["expo", "install", ...install]);
    log(`Installed ${install.length} packages`);
  }

  const notes = [];
  if (install.length > 0 && noInstall) {
    notes.push(`Install the packages: npx expo install ${install.join(" ")}`);
  }
  configure(project, log, notes);
  if (url) saveUrl(project, url, log);
  const screen = createScreen(project, Boolean(url), log);
  if (server) createServer(project, log, notes);

  if (!noInstall) printReport(await doctor(findProject(project.root), { url }));

  notes.push(
    screen.route
      ? `Open the chat at the route ${screen.route}, for example with <Link href="${screen.route}">. In a layout with tabs, add a tab for it.`
      : `Show <AssistantScreen /> from ./${screen.path} in your app.`,
    "Build the app once, because Ajora has native code: npx expo run:ios, or npx expo run:android",
  );
  console.log(`\nNext:\n${notes.map((note, i) => `${i + 1}. ${note}`).join("\n")}`);
}

function packagesToInstall({ listed }) {
  const wanted = [
    "@ajora/react-native",
    ...requiredPeers.filter((name) => name !== "react" && name !== "react-native"),
    // Reanimated 4 needs it, and does not bring it along.
    "react-native-worklets",
    // Without it, answers are plain text.
    "react-native-enriched-markdown",
  ];
  return wanted.filter((name) => !listed[name]).map(installable);
}

function configure({ configPath }, log, notes) {
  if (!configPath || basename(configPath) !== "app.json") {
    notes.push(
      `In ${configPath ? basename(configPath) : "your app config"}, add "${ICONS}" to plugins and set userInterfaceStyle to "automatic"`,
    );
    return;
  }
  const config = readJson(configPath);
  const expo = (config.expo ??= {});
  const plugins = (expo.plugins ??= []);
  let changed = false;
  if (!plugins.some((plugin) => [plugin].flat()[0] === ICONS)) {
    plugins.push(ICONS);
    changed = true;
  }
  // Without it, Expo apps are always light.
  if (!expo.userInterfaceStyle) {
    expo.userInterfaceStyle = "automatic";
    changed = true;
  }
  if (changed) {
    writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
    log("Added the icon font and dark mode to app.json");
  }
}

function saveUrl({ root }, url, log) {
  if (readEnv(root)[URL_VARIABLE] === url) return;
  const path = join(root, ".env.local");
  const before = existsSync(path) ? readFileSync(path, "utf8") : "";
  const kept = before
    .split("\n")
    .filter((line) => !line.startsWith(`${URL_VARIABLE}=`))
    .join("\n");
  const separator = kept && !kept.endsWith("\n") ? "\n" : "";
  writeFileSync(path, `${kept}${separator}${URL_VARIABLE}=${url}\n`);
  log(`Saved the server's address in .env.local as ${URL_VARIABLE}`);
}

function createScreen({ root, routesPath }, hasUrl, log) {
  const path = routesPath
    ? join(routesPath, "assistant.tsx")
    : join(root, existsSync(join(root, "src")) ? "src" : "", "AssistantScreen.tsx");
  const shown = relative(root, path);
  if (existsSync(path)) {
    log(`Kept ${shown}, which was there already`);
  } else {
    writeFileSync(path, screenSource(hasUrl));
    log(`Created ${shown}`);
  }
  return { path: shown, route: routesPath && "/assistant" };
}

const screenSource = (hasUrl) =>
  hasUrl
    ? `import { Ajora } from "@ajora/react-native";

export default function AssistantScreen() {
  return (
    <Ajora
      url={process.env.${URL_VARIABLE}}
      // Your server knows its users by their token:
      // getToken={() => session.accessToken}
    />
  );
}
`
    : `import { Ajora } from "@ajora/react-native";

export default function AssistantScreen() {
  // The demo answers from a script. Once you have a server, replace it with
  // url="https://example.com/api/ajora".
  return <Ajora demo />;
}
`;

function createServer({ root }, log, notes) {
  const target = join(root, "ajora-server");
  if (existsSync(target)) {
    log("Kept ajora-server, which was there already");
    return;
  }
  cpSync(SERVER_TEMPLATE, target, { recursive: true });
  const manifestPath = join(target, "package.json");
  const manifest = readJson(manifestPath);
  // The packages are released together.
  manifest.dependencies["@ajora/server"] = `^${library.version}`;
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  log("Created ajora-server");
  notes.push(
    "Start the server: cd ajora-server && npm install && npm run dev",
    "Connect the app to it with your computer's address: npx ajora init --url http://192.168.x.x:3000/api/ajora",
  );
}

function run(cwd, command, args) {
  console.log(`> ${command} ${args.join(" ")}`);
  const { status, error } = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (error || status !== 0) {
    throw new UserError(
      `"${command} ${args.join(" ")}" failed. Fix what it says above, then run this command again: it goes on where it stopped.`,
    );
  }
}
