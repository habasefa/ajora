import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Something the user can put right: shown without a stack. */
export class UserError extends Error {}

export const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

export const library = readJson(
  fileURLToPath(new URL("../package.json", import.meta.url)),
);

/** Peer packages that add something. The chat works without them. */
const EXTRAS = [
  "expo-audio",
  "expo-haptics",
  "react-native-enriched-markdown",
  "react-native-streamdown",
];

/**
 * Peer packages that the chat cannot do without. For npm most of them are
 * optional, because it would install the newest versions, and those do not fit
 * an older React Native. `init` installs the ones that fit.
 */
export const requiredPeers = Object.keys(library.peerDependencies).filter(
  (name) => !EXTRAS.includes(name),
);

/**
 * What to install for a package: Expo picks the version of those it knows, and
 * the newest of all others, which can be newer than Ajora supports.
 */
export function installable(name) {
  const range = library.peerDependencies[name];
  const hasLimit = range && /^[\^~\d]/.test(range);
  return hasLimit ? `${name}@${range.split("||").at(-1).trim()}` : name;
}

export const URL_VARIABLE = "EXPO_PUBLIC_AJORA_URL";

/** The app that `from` is in: the closest package.json with React Native. */
export function findProject(from) {
  for (let root = from; ; root = dirname(root)) {
    const path = join(root, "package.json");
    if (existsSync(path)) {
      const manifest = readJson(path);
      const listed = { ...manifest.devDependencies, ...manifest.dependencies };
      if (listed["react-native"]) return project(root, listed);
    }
    if (root === dirname(root)) {
      throw new UserError(
        "This is not a React Native app: no package.json here lists react-native.\n" +
          "Start one with `npx create-expo-app@latest`, or run this in your app's folder.",
      );
    }
  }
}

function project(root, listed) {
  const config = ["app.json", "app.config.js", "app.config.ts"].find((name) =>
    existsSync(join(root, name)),
  );
  const routes = ["src/app", "app"].find((name) => existsSync(join(root, name)));
  return {
    root,
    /** Name to range, from package.json. */
    listed,
    usesExpo: Boolean(listed.expo),
    /** app.json can be edited; a script can only be read. */
    configPath: config && join(root, config),
    /** Expo Router's folder of screens. */
    routesPath:
      listed["expo-router"] && routes ? join(root, routes) : undefined,
  };
}

/** Where a package is installed, also when a workspace keeps it higher up. */
export function installedPath(from, name) {
  for (let root = from; ; root = dirname(root)) {
    const path = join(root, "node_modules", name);
    if (existsSync(join(path, "package.json"))) return path;
    if (root === dirname(root)) return undefined;
  }
}

export function installedVersion(from, name) {
  const path = installedPath(from, name);
  return path && readJson(join(path, "package.json")).version;
}

/** Variables of the .env files. The later file wins, as in Expo. */
export function readEnv(root) {
  const variables = {};
  for (const name of [".env", ".env.development", ".env.local"]) {
    const path = join(root, name);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split("\n")) {
      const match = /^\s*(?:export\s+)?([\w.]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (match) variables[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
    }
  }
  return variables;
}
