# Coding agents

Ajora comes with a skill: instructions that teach a coding agent, such as Claude Code or Codex, how to
add, change and repair an Ajora chat. It has one recommended way for each task, the limits that must not
be crossed, and all of these guides, in the version that you have installed.

## Install it

In the folder of your app, once `@ajora/react-native` is installed:

```bash
npx ajora skill
```

It writes `.claude/skills/ajora/`, where Claude Code finds it by itself. Commit the folder, so that
everyone on your team has it. For other agents, say where they look for skills:

| Agent                                        | Command                                |
| -------------------------------------------- | -------------------------------------- |
| Claude Code                                  | `npx ajora skill`                      |
| Codex, and others that read `.agents/skills` | `npx ajora skill --dir .agents/skills` |
| An agent without skills                      | Any folder, and the line below         |

An agent that does not know skills can still read files. Add this to its instructions, for example to
`AGENTS.md`:

```md
Before you work on the chat, read .agents/skills/ajora/SKILL.md.
```

Run the command again after you update Ajora. It replaces the guides with those of the new version.

## Use it

Ask for what you want in your own words:

- "Add a support chat to this app, with a demo first."
- "Connect the chat to our server. The access token is in `useSession`."
- "Let the assistant open an order, and ask before it cancels one."
- "The chat stays on Connecting. Find out why."

In Claude Code, `/ajora` starts the skill directly.

The agent checks its own work with `npx ajora doctor --json` and the TypeScript compiler. It cannot see how
the chat looks on a phone, so look at it yourself.

## Without installing anything

[`llms.txt`](https://raw.githubusercontent.com/habasefa/ajora/master/llms.txt) lists the guides for agents that
read the web. They describe the latest release.
