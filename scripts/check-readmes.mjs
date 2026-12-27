// Fails if a package would be published without a real README. It looks into the
// tarball that npm would upload, not into the folder. Run `npm run build` first.
import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const { workspaces } = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
);
const MIN_CHARACTERS = 1_000;
/** npm cuts off what is longer. */
const MAX_BYTES = 64_000;

/** What is wrong with the README of a package, in words. */
export function problemsWith(name, readme) {
  if (readme === undefined) return ["there is no README.md in the tarball"];
  const problems = [];
  if (readme.trim().length < MIN_CHARACTERS) {
    problems.push(
      `README.md has only ${readme.trim().length} characters, less than ${MIN_CHARACTERS}`,
    );
  }
  if (Buffer.byteLength(readme) > MAX_BYTES) {
    problems.push(`README.md is longer than ${MAX_BYTES} bytes`);
  }
  if (!readme.split("\n").includes(`# ${name}`)) {
    problems.push(`README.md has no heading "# ${name}"`);
  }
  if (!readme.includes(`from "${name}`)) {
    problems.push(`README.md has no example that imports ${name}`);
  }
  return problems;
}

function check(workspace) {
  const folder = mkdtempSync(join(tmpdir(), "ajora-readme-"));
  try {
    const [{ name, version, filename, files }] = JSON.parse(
      execFileSync(
        "npm",
        [
          "pack",
          join(root, workspace),
          "--json",
          "--ignore-scripts",
          "--pack-destination",
          folder,
        ],
        { encoding: "utf8", maxBuffer: 1 << 26 },
      ),
    );
    const isPacked = files.some(({ path }) => path === "README.md");
    const readme = isPacked
      ? execFileSync(
          "tar",
          ["-xzOf", join(folder, filename), "package/README.md"],
          { encoding: "utf8" },
        )
      : undefined;
    return problemsWith(name, readme).map(
      (problem) => `${name}@${version}: ${problem}`,
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (process.argv[1] === import.meta.filename) {
  const problems = workspaces.flatMap(check);
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  console.log(`All ${workspaces.length} packages have a README for npm.`);
}
