import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { doctor } from "../doctor.mjs";
import { findProject, library, requiredPeers } from "../project.mjs";
import { checkServer } from "../server-check.mjs";
import { satisfies } from "../versions.mjs";

const CLI = fileURLToPath(new URL("../ajora.mjs", import.meta.url));

let root;
const write = (path, content) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(
    join(root, path),
    typeof content === "string" ? content : JSON.stringify(content),
  );
};
const read = (path) => readFileSync(join(root, path), "utf8");
const install = (name, version) =>
  write(`node_modules/${name}/package.json`, { name, version });
const ajora = (...args) => {
  const { stdout, stderr, status } = spawnSync("node", [CLI, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { output: stdout + stderr, status };
};

const VERSIONS = {
  "react-native": "0.88.2",
  "react-native-reanimated": "4.7.1",
  "react-native-gesture-handler": "3.3.0",
  "react-native-safe-area-context": "5.11.1",
  "@react-native-vector-icons/ionicons": "13.1.2",
  "@gorhom/bottom-sheet": "5.2.14",
  "@shopify/flash-list": "2.3.2",
  react: "19.3.0",
};

/** An Expo app in which nothing is wrong. */
function createApp({ without = [] } = {}) {
  const names = [
    ...requiredPeers,
    "@ajora/react-native",
    "react-native-worklets",
    "react-native-enriched-markdown",
  ].filter((name) => !without.includes(name));
  write("package.json", {
    dependencies: Object.fromEntries(names.map((name) => [name, "*"])),
  });
  for (const name of names) install(name, VERSIONS[name] ?? "58.0.0");
  write("node_modules/expo/bundledNativeModules.json", {});
  write("app.json", {
    expo: {
      userInterfaceStyle: "automatic",
      plugins: ["@react-native-vector-icons/ionicons"],
    },
  });
  write(
    "src/app/assistant.tsx",
    'import { Ajora } from "@ajora/react-native";\nexport default () => <Ajora demo />;',
  );
}

const problems = async (options) => {
  const { checks } = await doctor(findProject(root), options);
  return checks.filter(({ status }) => status !== "ok");
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "ajora-cli-"));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("versions", () => {
  it.each([
    ["13.1.5", "^13.1.2 || ^14.0.0", true],
    ["14.0.2", "^13.1.2 || ^14.0.0", true],
    ["15.0.0", "^13.1.2 || ^14.0.0", false],
    ["0.81.0", ">=0.81.0", true],
    ["0.80.9", ">=0.81.0", false],
    ["1.0.0-beta.1", ">=1.0.0", false],
    ["2.29.0", "~2.28.0", false],
    ["2.28.4", "~2.28.0", true],
    ["0.4.9", "^0.4.1", true],
    ["0.5.0", "^0.4.1", false],
    ["1.22.7", "1.22.7", true],
    ["1.22.8", "1.22.7", false],
    ["3.0.0", "*", true],
  ])("%s in %s: %s", (version, range, expected) => {
    expect(satisfies(version, range)).toBe(expected);
  });
});

describe("doctor", () => {
  it("has nothing to say about a correct app", async () => {
    createApp();
    expect(await problems()).toEqual([]);
  });

  it("names missing packages, with a command that installs a supported version", async () => {
    createApp({
      without: ["expo-clipboard", "@react-native-vector-icons/ionicons"],
    });
    expect(await problems()).toMatchObject([
      {
        id: "packages",
        status: "failed",
        fix: "npx expo install @react-native-vector-icons/ionicons@^14.0.0 expo-clipboard",
      },
    ]);
  });

  it("finds a package that only a dependency lists", async () => {
    createApp({ without: ["expo-clipboard"] });
    install("expo-clipboard", "58.0.0");
    expect(await problems()).toMatchObject([
      { id: "packages", fix: "npx expo install expo-clipboard" },
    ]);
  });

  it("finds versions that are too old, and ones Expo was not tested with", async () => {
    createApp();
    install("react-native", "0.79.0");
    write("node_modules/expo/bundledNativeModules.json", {
      "@shopify/flash-list": "2.0.2",
    });
    const found = await problems();
    expect(found.map(({ status }) => status)).toEqual(["failed", "warning"]);
    expect(found[0].message).toContain("react-native is 0.79.0");
    expect(found[1].message).toContain("@shopify/flash-list 2.3.2 (2.0.2)");
  });

  it("finds a second copy of React", async () => {
    createApp();
    install("@ajora/react-native/node_modules/react", "18.0.0");
    expect(await problems()).toMatchObject([
      { id: "duplicates", status: "failed" },
    ]);
  });

  it("finds a Reanimated plugin that Expo adds already, but not in a comment", async () => {
    createApp();
    const config = (plugin) =>
      `module.exports = { presets: ["babel-preset-expo"], ${plugin} };`;
    write("babel.config.js", config('plugins: ["react-native-worklets/plugin"]'));
    expect(await problems()).toMatchObject([{ id: "babel", status: "failed" }]);
    write("babel.config.js", config('plugins: [["react-native-worklets/plugin", { bundleMode: true }]]'));
    expect(await problems()).toEqual([]);
    write("babel.config.js", config("\n// react-native-worklets/plugin\n"));
    expect(await problems()).toEqual([]);
  });

  it("asks for the Reanimated plugin where Expo's preset is not used", async () => {
    createApp();
    write("babel.config.js", 'module.exports = { presets: ["module:@react-native/babel-preset"] };');

    expect(await problems()).toMatchObject([{ id: "babel", status: "failed" }]);
  });

  it("finds missing config and providers", async () => {
    createApp();
    write("app.json", { expo: {} });
    write(
      "src/app/assistant.tsx",
      'import { AjoraChat, AjoraProvider } from "@ajora/react-native";\n<AjoraProvider><AjoraChat /></AjoraProvider>;',
    );
    const found = await problems();
    expect(found.map(({ id, status }) => `${id} ${status}`)).toEqual([
      "config failed",
      "config warning",
      "setup failed",
      "server warning",
    ]);
    expect(found[2].message).toContain("GestureHandlerRootView");
  });

  it("finds secret keys in the app, and does not print them", async () => {
    createApp();
    write(
      ".env.local",
      'EXPO_PUBLIC_MODEL="sk-very-secret"\nEXPO_PUBLIC_NAME=shop\nOPENAI_API_KEY=sk-fine-here\n',
    );
    const found = await problems();
    expect(found).toMatchObject([{ id: "secrets", status: "failed" }]);
    expect(JSON.stringify(found)).toContain("EXPO_PUBLIC_MODEL");
    expect(JSON.stringify(found)).not.toContain("very-secret");
  });
});

describe("doctor and the server", () => {
  let server;
  let respond;
  let url;
  beforeEach(async () => {
    server = createServer((request, response) => respond(request, response));
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${server.address().port}/api`;
  });
  afterEach(() => server.close());

  const json = (response, status, body) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
  const statuses = async (options) =>
    [await checkServer({ url, ...options })]
      .flat()
      .map(({ id, status }) => `${id} ${status}`);
  const stream = (pieces, pause) => async (request, response) => {
    if (request.url.endsWith("/info")) {
      return json(response, 200, { agents: { default: {} } });
    }
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    const events = pieces.map((delta) => ({
      type: "TEXT_MESSAGE_CONTENT",
      delta,
    }));
    for (const event of events) {
      response.write(`data: ${JSON.stringify(event)}\n\n`);
      if (pause) await new Promise((resolve) => setTimeout(resolve, pause));
    }
    response.end();
  };
  const words = ["one ", "two ", "three ", "four ", "five ", "six "];

  it("tells sign-in from a wrong token", async () => {
    respond = (_, response) => json(response, 401, {});
    expect(await statuses()).toEqual(["server ok"]);
    expect(await statuses({ token: "old" })).toEqual(["server failed"]);
  });

  it("finds a wrong path", async () => {
    respond = (_, response) => json(response, 404, {});
    expect(await statuses()).toEqual(["server failed"]);
  });

  it("tells a streamed answer from one that arrives at once", async () => {
    respond = stream(words, 10);
    expect(await statuses({ chat: true })).toContain("answer ok");
    respond = stream(words, 0);
    expect(await statuses({ chat: true })).toContain("answer warning");
    respond = stream([], 0);
    expect(await statuses({ chat: true })).toContain("answer failed");
  });
});

describe("init", () => {
  it("writes the config and a screen, and changes nothing the second time", () => {
    write("package.json", {
      dependencies: { expo: "58", "expo-router": "58", "react-native": "0.88" },
    });
    write("app.json", { expo: { name: "shop", plugins: ["expo-router"] } });
    write("src/app/index.tsx", "");

    const first = ajora("init", "--no-install", "--url", "https://shop.test/api");
    expect(first.status).toBe(0);
    expect(first.output).toContain("npx expo install @ajora/react-native");
    expect(JSON.parse(read("app.json")).expo).toEqual({
      name: "shop",
      plugins: ["expo-router", "@react-native-vector-icons/ionicons"],
      userInterfaceStyle: "automatic",
    });
    expect(read(".env.local")).toBe(
      "EXPO_PUBLIC_AJORA_URL=https://shop.test/api\n",
    );
    expect(read("src/app/assistant.tsx")).toContain("EXPO_PUBLIC_AJORA_URL");

    const files = ["app.json", ".env.local", "src/app/assistant.tsx"];
    const before = files.map(read);
    ajora("init", "--no-install", "--url", "https://shop.test/api");
    expect(files.map(read)).toEqual(before);
  });

  it("changes the address, and keeps the other variables", () => {
    write("package.json", { dependencies: { expo: "58", "react-native": "0.88" } });
    write(".env.local", "A=1\nEXPO_PUBLIC_AJORA_URL=https://old.test\nB=2");
    ajora("init", "--no-install", "--url", "https://new.test");
    expect(read(".env.local")).toBe(
      "A=1\nB=2\nEXPO_PUBLIC_AJORA_URL=https://new.test\n",
    );
    expect(existsSync(join(root, "AssistantScreen.tsx"))).toBe(true);
  });

  it("creates a server that uses the release it belongs to", () => {
    write("package.json", { dependencies: { expo: "58", "react-native": "0.88" } });
    ajora("init", "--no-install", "--server");
    const { dependencies } = JSON.parse(read("ajora-server/package.json"));
    expect(dependencies["@ajora/server"]).toBe(`^${library.version}`);
  });

  it("explains itself outside an Expo app", () => {
    expect(ajora("init")).toMatchObject({ status: 1 });
    expect(ajora("init").output).toContain("not a React Native app");
    write("package.json", { dependencies: { "react-native": "0.88" } });
    expect(ajora("init").output).toContain("install-expo-modules");
  });
});

it("keeps the chat that an app has already", () => {
  root = mkdtempSync(join(tmpdir(), "ajora-"));
  createApp();
  write("Chat.tsx", 'import { AjoraChat } from "@ajora/react-native";\nexport const Chat = () => <AjoraChat />;');

  const { output } = ajora("init", "--no-install");

  expect(output).toContain("Kept the chat in Chat.tsx");
  expect(existsSync(join(root, "AssistantScreen.tsx"))).toBe(false);
  rmSync(root, { recursive: true, force: true });
});
