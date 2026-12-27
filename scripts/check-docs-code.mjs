// Checks the types of the examples in the guides. An example is checked if it
// starts with an import; others are excerpts. Run `npm run build` first.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
// Inside the packages, so that their dependencies are found.
const app = join(root, "packages/react-native/.docs-code");
const server = join(root, "packages/postgres/.docs-code");

const files = [
  "README.md",
  ...readdirSync(join(root, "docs"))
    .filter((name) => name.endsWith(".md"))
    .map((name) => `docs/${name}`),
  ...["react-native", "server", "postgres"].map(
    (name) => `packages/${name}/README.md`,
  ),
];

/** What the examples take from the reader's own project. */
const PROJECT = {
  "session.ts": `export declare function useSession(): {
  user: { id: string };
  getAccessToken: () => Promise<string>;
};
`,
  "globals.d.ts": `declare const process: { env: Record<string, string | undefined> };
declare module "@react-native-async-storage/async-storage" {
  const storage: import("@ajora/react-native").AjoraStorage;
  export default storage;
}
declare module "@react-native-vector-icons/*" {
  const Icon: import("react").ComponentType<any>;
  export default Icon;
}
declare const runtimeUrl: string;
declare const children: import("react").ReactNode;
declare const App: import("react").ComponentType;
`,
};
const SERVER_PROJECT = {
  "globals.d.ts": `declare const myMastraAgent: import("@mastra/core/agent").Agent;
declare const authenticate: import("@ajora/server").Authenticate;
declare const agents: Record<string, import("@ag-ui/client").AbstractAgent>;
`,
};

const options = {
  target: "ES2022",
  lib: ["ES2022"],
  module: "ESNext",
  moduleResolution: "bundler",
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  esModuleInterop: true,
};
const setUp = (folder, compilerOptions, project) => {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder);
  const config = { compilerOptions: { ...options, ...compilerOptions } };
  for (const [name, text] of Object.entries({
    "tsconfig.json": JSON.stringify(config),
    ...project,
  })) {
    writeFileSync(join(folder, name), text);
  }
};

setUp(
  app,
  {
    jsx: "react-jsx",
    types: ["react", "react-native"],
    // What readers get when they install it today.
    paths: { zod: ["../../../node_modules/zod4"] },
  },
  PROJECT,
);
setUp(server, { types: ["node"] }, SERVER_PROJECT);

let count = 0;
for (const file of files) {
  const source = readFileSync(join(root, file), "utf8");
  for (const match of source.matchAll(/^```tsx?\n(import [\s\S]*?)^```/gm)) {
    const line = source.slice(0, match.index).split("\n").length + 1;
    const code = match[1];
    const folder = /from "@ajora\/(server|postgres)/.test(code) ? server : app;
    const name = file.replace(/[/.]/g, "-");
    // As many lines above it as in the guide, so that errors name the line.
    writeFileSync(
      join(folder, `${name}-${line}.tsx`),
      "\n".repeat(line - 1) + code,
    );
    count += 1;
  }
}

let failed = false;
for (const folder of [app, server]) {
  try {
    execFileSync("npx", ["tsc", "-p", folder], { cwd: root, stdio: "pipe" });
    rmSync(folder, { recursive: true });
  } catch (error) {
    failed = true;
    console.error(String(error.stdout));
  }
}
if (failed) process.exit(1);
console.log(`Checked the types of ${count} examples in the guides.`);
