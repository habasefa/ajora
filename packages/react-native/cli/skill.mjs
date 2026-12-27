import { cpSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { UserError } from "./project.mjs";

const SOURCE = fileURLToPath(new URL("../skills/ajora", import.meta.url));

export function copySkill(root, { dir = ".claude/skills" } = {}) {
  if (!existsSync(SOURCE)) {
    throw new UserError("This copy of @ajora/react-native has no skill in it.");
  }
  const target = join(root, dir, "ajora");
  // The skill belongs to the installed version, so an older copy is replaced.
  cpSync(SOURCE, target, { recursive: true });
  console.log(`The Ajora skill is in ${relative(root, target)}.`);
  console.log("Run this again after you update @ajora/react-native.");
}
