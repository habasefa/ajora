import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import {
  installable,
  installedPath,
  installedVersion,
  library,
  readEnv,
  readJson,
  requiredPeers,
  URL_VARIABLE,
} from "./project.mjs";
import { checkServer } from "./server-check.mjs";
import { satisfies } from "./versions.mjs";

const ICONS = "@react-native-vector-icons/ionicons";
const SKIPPED = /^(node_modules|ios|android|dist|build|coverage|ajora-server|\..*)$/;

/**
 * Every check returns `{ id, status, message, fix }`, or a list of them. The
 * status is "ok", "warning" (works, but not as it should) or "failed".
 */
export async function doctor(project, { url, token, chat } = {}) {
  const env = readEnv(project.root);
  const sources = readSources(project.root);
  const checks = [
    checkPackages(project),
    checkDuplicates(project),
    checkBabel(project),
    checkConfig(project),
    checkSetup(sources),
    checkSecrets(env),
    await checkServer({
      url: url ?? process.env[URL_VARIABLE] ?? env[URL_VARIABLE],
      token,
      chat,
      isDemo: sources.some(({ code }) => /<Ajora\b[^>]*\bdemo\b/.test(code)),
    }),
  ].flat();
  return {
    ok: checks.every(({ status }) => status !== "failed"),
    version: library.version,
    checks,
  };
}

export function printReport({ checks }) {
  const signs = { ok: "✓", warning: "!", failed: "✗" };
  console.log();
  for (const { status, message, fix } of checks) {
    console.log(`${signs[status]} ${message}`);
    if (fix) console.log(`    ${fix.replaceAll("\n", "\n    ")}`);
  }
}

const ok = (id, message) => ({ id, status: "ok", message });
const warning = (id, message, fix) => ({ id, status: "warning", message, fix });
const failed = (id, message, fix) => ({ id, status: "failed", message, fix });

function checkPackages({ root, listed, usesExpo }) {
  const id = "packages";
  const add = usesExpo ? "npx expo install" : "npm install";
  const missing = requiredPeers.filter((name) => !installedVersion(root, name));
  const unlisted = requiredPeers.filter(
    // Expo and React Native only build what the app itself lists.
    (name) => !listed[name] && !missing.includes(name),
  );
  const problems = [];
  if (missing.length + unlisted.length > 0) {
    const names = [...missing, ...unlisted];
    problems.push(
      failed(id, `package.json lacks ${names.join(", ")}`, `${add} ${names.map(installable).join(" ")}`),
    );
  }

  const expoPath = installedPath(root, "expo");
  const expoVersions = expoPath
    ? readJson(join(expoPath, "bundledNativeModules.json"))
    : {};
  const wrong = [];
  for (const name of requiredPeers) {
    const version = installedVersion(root, name);
    if (!version) continue;
    const range = library.peerDependencies[name];
    if (!satisfies(version, range)) {
      problems.push(
        failed(id, `${name} is ${version}, but Ajora needs ${range}`, `${add} ${installable(name)}`),
      );
    } else if (expoVersions[name] && !satisfies(version, expoVersions[name])) {
      wrong.push(`${name} ${version} (${expoVersions[name]})`);
    }
  }
  if (wrong.length > 0) {
    problems.push(
      warning(
        id,
        `These differ from what your Expo SDK was tested with: ${wrong.join(", ")}`,
        "npx expo install --fix",
      ),
    );
  }

  const reanimated = installedVersion(root, "react-native-reanimated");
  if (reanimated && satisfies(reanimated, ">=4.0.0") && !listed["react-native-worklets"]) {
    problems.push(
      failed(id, "Reanimated 4 needs react-native-worklets", `${add} react-native-worklets`),
    );
  }
  if (
    !installedVersion(root, "react-native-enriched-markdown") &&
    !installedVersion(root, "react-native-streamdown")
  ) {
    problems.push(
      warning(
        id,
        "Answers show as plain text, without bold, lists or links",
        `${add} react-native-enriched-markdown`,
      ),
    );
  }
  return problems.length > 0 ? problems : ok(id, "All packages are there");
}

function checkDuplicates({ root }) {
  const id = "duplicates";
  const own = installedPath(root, library.name);
  if (!own) {
    return failed(id, `${library.name} is not installed`, `npx expo install ${library.name}`);
  }
  const twice = ["react", "react-native", ...requiredPeers].filter((name) =>
    existsSync(join(own, "node_modules", name, "package.json")),
  );
  return twice.length > 0
    ? failed(
        id,
        `${twice.join(", ")} is installed twice, which breaks hooks and native views`,
        "Delete node_modules and the lockfile's entries for it, and install again. In a monorepo, list the same version in every package.",
      )
    : ok(id, "No package is installed twice");
}

function checkBabel({ root, usesExpo }) {
  const id = "babel";
  const name = ["babel.config.js", "babel.config.cjs", ".babelrc", "babel.config.json"].find(
    (file) => existsSync(join(root, file)),
  );
  const code = name ? withoutComments(readFileSync(join(root, name), "utf8")) : "";
  const plugins = ["react-native-worklets/plugin", "react-native-reanimated/plugin"].filter(
    // With options, it is there on purpose, for example for Bundle Mode.
    (plugin) => new RegExp(`${plugin}["'](?!\\s*,\\s*\\{)`).test(code),
  );
  // Expo uses its preset without a config file too.
  const isAdded = name ? code.includes("babel-preset-expo") : usesExpo;
  if (plugins.length === 2 || (isAdded && plugins.length > 0)) {
    return failed(
      id,
      `${name} adds the Reanimated plugin a second time`,
      isAdded
        ? `Remove ${plugins.join(" and ")} from ${name}: babel-preset-expo adds it`
        : "Keep only react-native-worklets/plugin (Reanimated 4) or react-native-reanimated/plugin (Reanimated 3)",
    );
  }
  if (!isAdded && !/react-native-(worklets|reanimated)\/plugin/.test(code)) {
    return failed(
      id,
      "The Reanimated plugin is missing",
      'Add "react-native-worklets/plugin" (Reanimated 4) or "react-native-reanimated/plugin" (Reanimated 3) as the last plugin of babel.config.js',
    );
  }
  return ok(id, "Babel is set up for Reanimated");
}

function checkConfig({ configPath, usesExpo }) {
  const id = "config";
  if (!usesExpo) return [];
  const code = configPath ? readFileSync(configPath, "utf8") : "";
  const name = configPath ? basename(configPath) : "app.json";
  const problems = [];
  if (!code.includes(ICONS)) {
    problems.push(
      failed(id, "The icon font is not part of the app", `Add "${ICONS}" to plugins in ${name}, and build the app again`),
    );
  }
  if (!/userInterfaceStyle["']?\s*:\s*["'](automatic|dark)/.test(code)) {
    problems.push(
      warning(id, "The app is always light", `Set "userInterfaceStyle": "automatic" in ${name}, and build the app again`),
    );
  }
  return problems.length > 0 ? problems : ok(id, `${name} is set up`);
}

function checkSetup(sources) {
  const id = "setup";
  const using = sources.filter(({ code }) => code.includes(library.name));
  if (using.length === 0) {
    return warning(id, "No screen uses Ajora yet", "npx ajora init creates one");
  }
  // `Ajora` brings all of it.
  if (using.some(({ code }) => /<Ajora\b/.test(code))) {
    return ok(id, `${using[0].path} shows the chat`);
  }
  const problems = [];
  for (const [component, why] of [
    ["AjoraProvider", "connects to the server"],
    ["GestureHandlerRootView", "handles touches, and has to fill the screen"],
  ]) {
    if (!sources.some(({ code }) => code.includes(`<${component}`))) {
      problems.push(
        failed(id, `${component} is missing: it ${why}`, `Wrap the app in <${component}>, or use <Ajora>, which brings everything it needs`),
      );
    }
  }
  return problems.length > 0 ? problems : ok(id, "The providers are there");
}

function checkSecrets(env) {
  const id = "secrets";
  const exposed = Object.entries(env)
    .filter(
      ([name, value]) =>
        name.startsWith("EXPO_PUBLIC_") &&
        // Keys that open a paid account. The value itself is never printed.
        (/^(sk-|sk_live_|AIza|gsk_|xai-)/.test(value) ||
          /(SECRET|OPENAI|ANTHROPIC|GROQ|GEMINI|MISTRAL|OPENROUTER).*(KEY|TOKEN|SECRET)?/.test(name)) &&
        value !== "" &&
        !URL.canParse(value),
    )
    .map(([name]) => name);
  return exposed.length > 0
    ? failed(
        id,
        `${exposed.join(", ")} ends up inside the app, where anyone can read it`,
        "Move it to the server without the EXPO_PUBLIC_ prefix, and replace the key if the app was already shared",
      )
    : ok(id, "No secret keys in the app's variables");
}

const withoutComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

/** The app's own code, without comments. */
export function readSources(root) {
  const sources = [];
  const visit = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED.test(entry.name)) visit(path);
      } else if (/\.[jt]sx?$/.test(entry.name)) {
        sources.push({
          path: relative(root, path),
          code: withoutComments(readFileSync(path, "utf8")),
        });
      }
    }
  };
  visit(root);
  return sources;
}
