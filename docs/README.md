# Ajora documentation

Ajora is an AI agent chat for React Native and Expo, with the server to go with it.

**New here?** [Getting started](getting-started.md) takes you from an empty Expo app to a chat that
streams its answers, and then to your own agent.

## Set up

| Guide                                 | What it covers                                                           |
| ------------------------------------- | ------------------------------------------------------------------------ |
| [Getting started](getting-started.md) | Add the chat to an app, connect a server, sign users in                  |
| [Core concepts](core-concepts.md)     | Agents, threads, runs and models, and which side is responsible for what |
| [Server](server.md)                   | Run agents, sign-in, options, routes, proxies                            |
| [Postgres](postgres.md)               | Keep chats, share them between servers, limits and titles                |

## Make it yours

| Guide                                                               | What it covers                                                       |
| ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [Chat UI](chat-ui.md)                                               | Full screen, popup or sheet. Composer, suggestions, scrolling, slots |
| [Theming](theming-and-customization.md)                             | Colors, type, dark mode, presets, styles for single parts            |
| [Draw it yourself](own-ui.md)                                       | The conversation as a hook, with a design of your own                |
| [Localization and accessibility](localization-and-accessibility.md) | Texts, right to left, screen readers, known limits                   |

## Let the agent do things

| Guide                                         | What it covers                                               |
| --------------------------------------------- | ------------------------------------------------------------ |
| [Tools and generative UI](hooks-and-tools.md) | Tools in the app, cards for tool calls, sources, app context |
| [Approvals](approvals.md)                     | Ask the user before something happens                        |
| [Attachments](attachments.md)                 | Photos and files, from the picker to the model               |
| [Voice input](voice.md)                       | A microphone in the composer                                 |

## Rely on it

| Guide                                                     | What it covers                                  |
| --------------------------------------------------------- | ----------------------------------------------- |
| [Threads and history](threads.md)                         | Open, list, rename and delete chats             |
| [Offline, reconnecting and drafts](offline-and-resume.md) | What survives a lost connection or a closed app |
| [Error handling](error-handling.md)                       | Report errors, and change what users see        |
| [Performance](performance.md)                             | What keeps the chat fast, and how to measure it |

## Look up

| Page                                  | What it covers                                                  |
| ------------------------------------- | --------------------------------------------------------------- |
| [API reference](api-reference.md)     | Components, props, hooks and types of `@ajora/react-native`     |
| [Troubleshooting](troubleshooting.md) | `npx ajora doctor`, and symptoms with their fixes               |
| [Upgrading](upgrading.md)             | Between versions, and from `react-native-ajora`                 |
| [Coding agents](coding-agents.md)     | A skill that teaches Claude Code, Codex and others to use Ajora |

Changelogs: [`@ajora/react-native`](../packages/react-native/CHANGELOG.md),
[`@ajora/server`](../packages/server/CHANGELOG.md),
[`@ajora/postgres`](../packages/postgres/CHANGELOG.md).

These guides are for the latest release. The three packages are released together, with the same
version. A newer server works with older apps.

To work on Ajora itself, read [CONTRIBUTING.md](../CONTRIBUTING.md).
