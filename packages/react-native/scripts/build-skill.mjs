// The skill's references are the guides in docs/, so that there is one text.
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../../..");
const target = join(import.meta.dirname, "../skills/ajora/references");
const online = "https://github.com/habasefa/ajora/blob/master";

/** All but the index for people and the page about this skill. */
const guides = Object.fromEntries(
  readdirSync(join(root, "docs"))
    .filter((name) => name.endsWith(".md"))
    .filter((name) => name !== "README.md" && name !== "coding-agents.md")
    .map((name) => [`docs/${name}`, name]),
);

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const [source, name] of Object.entries(guides)) {
  const folder = join(source, "..");
  const guide = readFileSync(join(root, source), "utf8")
    // Pictures, and the marks of check:docs, are of no use to an agent.
    .replace(/^(<img\b[^>]*>\s*|<!--.*-->\n)+\n/gm, "");
  const text = guide.replace(
    /\]\((?!https?:|mailto:|#)([^)#]+)(#[^)]*)?\)/g,
    (_link, path, anchor = "") => {
      const file = join(folder, path);
      return `](${guides[file] ?? `${online}/${file}`}${anchor})`;
    },
  );
  writeFileSync(join(target, name), text);
}
