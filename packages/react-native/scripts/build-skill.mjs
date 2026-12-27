// The skill's references are the guides in docs/, so that there is one text.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../../..");
const target = join(import.meta.dirname, "../skills/ajora/references");
const online = "https://github.com/habasefa/ajora/blob/master";

const guides = {
  "docs/getting-started.md": "getting-started.md",
  "docs/core-concepts.md": "core-concepts.md",
  "docs/chat-ui.md": "chat-ui.md",
  "docs/own-ui.md": "own-ui.md",
  "docs/hooks-and-tools.md": "hooks-and-tools.md",
  "docs/voice.md": "voice.md",
  "docs/theming-and-customization.md": "theming-and-customization.md",
  "docs/error-handling.md": "error-handling.md",
  "docs/upgrading.md": "upgrading.md",
  "docs/troubleshooting.md": "troubleshooting.md",
  "docs/api-reference.md": "api-reference.md",
  "packages/server/README.md": "server.md",
};

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const [source, name] of Object.entries(guides)) {
  const folder = join(source, "..");
  const text = readFileSync(join(root, source), "utf8").replace(
    /\]\((?!https?:|mailto:|#)([^)#]+)(#[^)]*)?\)/g,
    (_link, path, anchor = "") => {
      const file = join(folder, path);
      return `](${guides[file] ?? `${online}/${file}`}${anchor})`;
    },
  );
  writeFileSync(join(target, name), text);
}
