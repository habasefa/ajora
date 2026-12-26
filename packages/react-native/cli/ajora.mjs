#!/usr/bin/env node
import { parseArgs } from "node:util";
import { doctor, printReport } from "./doctor.mjs";
import { init } from "./init.mjs";
import { findProject, UserError } from "./project.mjs";
import { copySkill } from "./skill.mjs";

const HELP = `Usage: npx ajora <command>

  init       Sets Ajora up in this app: packages, config and a chat screen
    --url <url>    Connect to this server. Without it, the chat is a demo
    --server       Also create a small server in ajora-server/
    --no-install   Only write files, and print the install command

  doctor     Finds what is missing or wrong, and says how to fix it
    --json         For scripts and agents
    --url <url>    The server to check. Default: EXPO_PUBLIC_AJORA_URL
    --chat         Also send "Hello" to the agent and check that it streams
                   For servers with sign-in, set AJORA_TOKEN to a user's token

  skill      Copies the instructions for coding agents into this project
    --dir <path>   Default: .claude/skills
`;

const OPTIONS = {
  init: {
    url: { type: "string" },
    server: { type: "boolean" },
    "no-install": { type: "boolean" },
  },
  doctor: {
    json: { type: "boolean" },
    url: { type: "string" },
    chat: { type: "boolean" },
  },
  skill: { dir: { type: "string" } },
};

async function main([command, ...args]) {
  if (!command || [command, ...args].some((arg) => /^(help|--help|-h)$/.test(arg))) {
    console.log(HELP);
    return;
  }
  const options = OPTIONS[command];
  if (!options) throw new UserError(`Unknown command "${command}".\n\n${HELP}`);
  const { values } = parse(args, options);

  if (command === "skill") return copySkill(process.cwd(), values);
  if (command === "init") return init(findProject(process.cwd()), values);

  const report = await doctor(findProject(process.cwd()), {
    ...values,
    token: process.env.AJORA_TOKEN,
  });
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else printReport(report);
  if (!report.ok) process.exitCode = 1;
}

function parse(args, options) {
  try {
    return parseArgs({ args, options });
  } catch (error) {
    throw new UserError(`${error.message}\n\n${HELP}`);
  }
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error instanceof UserError ? error.message : error);
  process.exitCode = 1;
});
