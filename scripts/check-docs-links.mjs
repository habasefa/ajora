// Checks the links and pictures of the guides: relative ones, those to this
// repository on GitHub, and the headings that they point to.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const PACKAGES = ["react-native", "server", "postgres"];
/** What GitHub shows on `master` is what is in this folder. */
const REPOSITORY =
  /^https:\/\/(?:github\.com\/habasefa\/ajora\/(?:blob|tree)|raw\.githubusercontent\.com\/habasefa\/ajora)\/master\//;

const files = [
  "README.md",
  "CONTRIBUTING.md",
  "CODE_OF_CONDUCT.md",
  "SECURITY.md",
  "llms.txt",
  ".github/PULL_REQUEST_TEMPLATE.md",
  "example-app/README.md",
  ...fs
    .readdirSync(path.join(root, "docs"))
    .filter((file) => file.endsWith(".md"))
    .map((file) => `docs/${file}`),
  ...PACKAGES.flatMap((name) => [
    `packages/${name}/README.md`,
    `packages/${name}/CHANGELOG.md`,
  ]),
];

const withoutCode = (text) => text.replace(/^```[\s\S]*?^```/gm, "");

/** The anchors that GitHub gives to headings. */
const anchors = new Map();
function anchorsOf(file) {
  if (!anchors.has(file)) {
    const names = new Set();
    const text = withoutCode(fs.readFileSync(file, "utf8"));
    for (const [, heading] of text.matchAll(/^#{1,6} +(.+?) *$/gm)) {
      const slug = heading
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "")
        .replaceAll(" ", "-");
      let name = slug;
      for (let n = 1; names.has(name); n++) name = `${slug}-${n}`;
      names.add(name);
    }
    anchors.set(file, names);
  }
  return anchors.get(file);
}

const problems = [];
let count = 0;
for (const file of files) {
  const source = withoutCode(fs.readFileSync(path.join(root, file), "utf8"));
  // npm shows a README alone, so its links have to work from there.
  const isOnNpm = /^packages\/[^/]+\/README\.md$/.test(file);
  const targets = [
    ...source.matchAll(/\]\(([^)\s]+)\)/g),
    ...source.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g),
  ].map(([, target]) => target);

  for (const target of targets) {
    count += 1;
    const isOurs = REPOSITORY.test(target);
    if (/^(https?:|mailto:|tel:)/.test(target) && !isOurs) continue;
    if (isOnNpm && !isOurs && !target.startsWith("#")) {
      problems.push(`${file}: ${target} is relative, which breaks on npm`);
      continue;
    }

    const [local, anchor] = decodeURIComponent(target).split("#");
    const base = isOurs ? root : path.dirname(path.join(root, file));
    const found = local
      ? path.resolve(base, local.replace(REPOSITORY, ""))
      : path.join(root, file);
    if (!fs.existsSync(found)) {
      problems.push(`${file}: ${target} does not exist`);
    } else if (
      anchor &&
      found.endsWith(".md") &&
      !anchorsOf(found).has(anchor)
    ) {
      problems.push(`${file}: ${target} has no such heading`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Checked ${count} links and pictures in ${files.length} files.`);
