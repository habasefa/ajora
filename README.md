<div align="center">

# Ajora

**AI agent chat for React Native and Expo, from the screen to the server.**

[![npm](https://img.shields.io/npm/v/@ajora/react-native.svg)](https://www.npmjs.com/package/@ajora/react-native)
[![CI](https://github.com/habasefa/ajora/actions/workflows/ci.yml/badge.svg)](https://github.com/habasefa/ajora/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Get started](docs/getting-started.md) ·
[Documentation](docs/README.md) ·
[API reference](docs/api-reference.md) ·
[Example app](example-app)

</div>

<p align="center">
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/streaming.webp" alt="An answer being written: first the text, then a list and a table" width="250" />
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/approval-dark.webp" alt="The agent asks before it deletes a file, with the buttons Approve and Decline" width="250" />
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/tools-light.webp" alt="An answer with the steps of the agent above it and its sources below" width="250" />
</p>

Ajora is the chat between your users and your agent: a native interface for the app, and a server that runs the agent, signs users
in and keeps the conversations. Both are open source and run on your own infrastructure.

## Quick start

In an Expo app (`npx create-expo-app@latest` makes one):

```bash
npx expo install @ajora/react-native
npx ajora init
npx expo run:ios # or run:android
```

`init` installs what Ajora is built on, sets up the app and creates this screen:

```tsx
import { Ajora } from "@ajora/react-native";

export default function AssistantScreen() {
  return <Ajora demo />;
}
```

That is a chat that streams its answers, from a script on the phone. No server, model or key is needed yet.

### Connect your agent

```bash
npx ajora init --server # creates a small server in ajora-server/
```

Then give the chat its address, and the token of the user who is signed in:

```tsx
import { Ajora } from "@ajora/react-native";
import { useSession } from "./session";

export default function AssistantScreen() {
  const { user, getAccessToken } = useSession();
  return (
    <Ajora
      key={user.id}
      url="https://example.com/api/ajora"
      getToken={getAccessToken}
    />
  );
}
```

[Getting started](docs/getting-started.md) goes through it step by step. If something does not work, `npx ajora doctor` says what is
wrong and how to fix it.

## What you get

| Feature                         | How it works                                                                                                                                              |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Streaming that reads well**   | Text appears at an even pace. Markdown with tables, code and LaTeX is drawn natively. A new question moves to the top, with its answer below it.          |
| **You see what the agent does** | Steps, thoughts and sources, to be opened. A tool can have a [card of your own](docs/hooks-and-tools.md#a-card-for-a-tool).                               |
| **The agent asks first**        | [Approvals](docs/approvals.md), choices and questions, enforced by the server and still open after a restart.                                             |
| **Made for phones**             | An answer [goes on](docs/offline-and-resume.md) after a lost connection or a closed app, and the agent is never asked twice. Drafts are kept.             |
| **The whole composer**          | [Photos and files](docs/attachments.md), [voice](docs/voice.md), editing a question, and sending the next one during an answer.                           |
| **Yours at every level**        | A [theme](docs/theming-and-customization.md), [slots](docs/chat-ui.md#slots) for each part, or [`useChat`](docs/own-ui.md) and a design of your own.      |
| **Its own server**              | [`@ajora/server`](docs/server.md) signs users in, runs your agents and keeps each chat private. [Postgres](docs/postgres.md) shares them between servers. |

<p align="center">
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/math-light.webp" alt="An answer with a formula, a block of code and a table" width="250" />
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/brand-light.webp" alt="The same chat in green, with a weather card" width="250" />
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/own.webp" alt="A chat that looks like a terminal, made with useChat" width="250" />
</p>

The [example app](example-app) shows the last two: one chat with a brand on it, and one drawn from scratch.

## Packages

| Package                                        | What it does                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| [`@ajora/react-native`](packages/react-native) | The chat, hooks and tools for your app                              |
| [`@ajora/server`](packages/server)             | Runs your agents, streams their answers, keeps chats to their owner |
| [`@ajora/postgres`](packages/postgres)         | Keeps those chats in Postgres, shared by all your servers           |

They talk [AG-UI](https://docs.ag-ui.com/), an open protocol, so each side also works alone: the app with a CopilotKit-compatible
runtime, the server with any AG-UI client. They follow [semantic versioning](https://semver.org): what can break your app only comes
in a major version.

## Compatibility

|              | Supported                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Expo         | SDK 54 or newer, as a [development build](https://docs.expo.dev/develop/development-builds/introduction/). Not in Expo Go |
| React Native | 0.81 or newer, with the New Architecture. Also without Expo's tools                                                       |
| Platforms    | iOS and Android. The web is not tested                                                                                    |
| Node.js      | 20 or newer for the app, 22 or newer for the server                                                                       |
| Agents       | Any [AG-UI](https://docs.ag-ui.com/) agent, Mastra 1.4 or newer, or your own code                                         |

Things to know before you choose it:

- Screen reader support is built in and covered by tests, but it has not been tried by hand with VoiceOver or TalkBack on a
  real device. There is one [known gap on iPhone](docs/localization-and-accessibility.md#known-limits).
- Speed has not been measured on low-cost phones yet. There is a
  [test](docs/performance.md#measure) that you can run on yours.
- Regenerating an answer replaces it. Users cannot switch between versions of an answer.
- With `@ajora/server`, users can attach photos. PDFs and other files are
  [not passed on to the model](docs/attachments.md#limits).

## With a coding agent

`npx ajora skill` teaches Claude Code, Codex and other coding agents to work with the version that you have installed.
[How to use it](docs/coding-agents.md).

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as [SECURITY.md](SECURITY.md)
describes.

## License

[MIT](LICENSE) © [Habtamu Asefa](https://github.com/habasefa)
