// Checks the code in the guides against the types of the packages. Run
// `npm run build` first.
//
// - Every `ts` and `tsx` block is compiled. One without imports is an excerpt:
//   what it uses of the packages, React and React Native is imported for it.
// - `declare function useX(…): …` documents a hook. The real one must fit it.
// - A table after `<!-- props of AjoraChatProps -->` lists properties of that
//   type. Each of them must exist.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import ts from "typescript";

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
declare module "@sentry/react-native" {
  export function captureException(error: unknown, context?: object): void;
}
declare const runtimeUrl: string;
declare const accessToken: string;
declare const children: import("react").ReactNode;
declare const App: import("react").ComponentType;
declare const openSignIn: () => void;
`,
};
const SERVER_PROJECT = {
  "globals.d.ts": `declare const myMastraAgent: import("@mastra/core/agent").Agent;
declare const authenticate: import("@ajora/server").Authenticate;
declare const agents: Record<string, import("@ag-ui/client").AbstractAgent>;
declare const runtime: import("@ajora/server").AjoraRuntime;
declare const runner: import("@ajora/server").AgentRunner;
declare const basePath: string;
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

const exportsOf = (path) => {
  const file = join(root, path);
  const program = ts.createProgram([file], { skipLibCheck: true });
  const checker = program.getTypeChecker();
  const module = checker.getSymbolAtLocation(program.getSourceFile(file));
  return checker.getExportsOfModule(module).map(({ name }) => name);
};

/** What an excerpt may use without importing it. */
const APP_MODULES = {
  "@ajora/react-native": exportsOf(
    "packages/react-native/lib/native/index.d.ts",
  ),
  "@ajora/react-native/voice": ["VoiceInput"],
  react: ["useCallback", "useEffect", "useMemo", "useRef", "useState"],
  "react-native": [
    "Button",
    "FlatList",
    "Pressable",
    "StyleSheet",
    "Text",
    "View",
  ],
  zod: ["z"],
};
const SERVER_MODULES = {
  "@ajora/postgres": exportsOf("packages/postgres/dist/index.d.ts"),
  "@ajora/server": exportsOf("packages/server/dist/index.d.ts"),
  "@ajora/server/mastra": ["MastraAgent"],
};

/** The imports that an excerpt needs, on one line. */
function importsFor(code, modules) {
  const words = new Set(
    code.replace(/^\s*\/\/.*$/gm, "").match(/[A-Za-z_]\w*/g),
  );
  const own = new Set(
    [
      ...code.matchAll(
        /\b(?:function|const|let|class|type|interface)\s+([A-Za-z_]\w*)/g,
      ),
    ].map(([, name]) => name),
  );
  return Object.entries(modules)
    .map(([module, names]) => {
      const used = names.filter((name) => words.has(name) && !own.has(name));
      return used.length
        ? `import { ${used.join(", ")} } from "${module}";`
        : "";
    })
    .join(" ");
}

let count = 0;
let propsCount = 0;
for (const file of files) {
  const source = readFileSync(join(root, file), "utf8");
  const name = file.replace(/[/.]/g, "-");
  const lineOf = (index) => source.slice(0, index).split("\n").length;
  const write = (folder, line, first, code) =>
    // As many lines above it as in the guide, so that errors name the line.
    writeFileSync(
      join(folder, `${name}-${line}.tsx`),
      `${"\n".repeat(line - 2)}${first}\n${code}`,
    );

  for (const match of source.matchAll(/^```(\w+)([^\n]*)\n([\s\S]*?)^```/gm)) {
    const [, language, , code] = match;
    if (!/^(tsx?|jsx?)$/.test(language)) continue;
    const line = lineOf(match.index) + 1;
    const isServer = code.startsWith("import ")
      ? /from "(@ajora\/(server|postgres)|@mastra\/)/.test(code)
      : /^(packages\/(server|postgres)|docs\/(server|postgres))/.test(file);
    const folder = isServer ? server : app;
    if (code.startsWith("import ")) {
      write(folder, line, "", code);
    } else {
      // The documented signature gets a name of its own, and the real function
      // has to be usable as described.
      const real = [];
      const text = code.replace(
        /^(?:export )?declare function (\w+)/gm,
        (_, hook) => {
          real.push(hook);
          return `declare function documented_${hook}`;
        },
      );
      const module = isServer ? "@ajora/server" : "@ajora/react-native";
      const checks = real.map(
        (hook) =>
          `const ${hook}_fits: typeof documented_${hook} = (null as unknown as typeof import("${module}")).${hook};`,
      );
      write(
        folder,
        line,
        `${importsFor(text, isServer ? SERVER_MODULES : APP_MODULES)} export {};`,
        `${text}${checks.join("\n")}\n`,
      );
    }
    count += 1;
  }

  for (const match of source.matchAll(
    /^<!-- props of (\w+) -->\n\n((?:\|.*\n)+)/gm,
  )) {
    const [, type, table] = match;
    const isServer = APP_MODULES["@ajora/react-native"].indexOf(type) < 0;
    const names = table
      .split("\n")
      .slice(2)
      .flatMap((row) => row.split("|")[1]?.match(/(?<=`)\w+(?=`)/g) ?? []);
    const from = isServer
      ? type in { PostgresAgentRunnerOptions: 1, RunnerHooks: 1 }
        ? "@ajora/postgres"
        : type === "MastraAgentConfig"
          ? "@ajora/server/mastra"
          : "@ajora/server"
      : "@ajora/react-native";
    const line = lineOf(match.index);
    // `keyof` of a union has only what all members have.
    write(
      isServer ? server : app,
      line,
      `type Keys<T> = T extends unknown ? keyof T : never; type Documented = Keys<import("${from}").${type}>; export {};`,
      `const names: Documented[] = ${JSON.stringify(names)};\n`,
    );
    propsCount += names.length;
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
console.log(
  `Checked the types of ${count} examples and ${propsCount} documented props.`,
);
