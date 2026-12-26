<div align="center">

# Ajora

**Build polished AI agent chat experiences for React Native and Expo.**

[![npm version](https://img.shields.io/npm/v/@ajora/react-native.svg)](https://www.npmjs.com/package/@ajora/react-native)
[![npm downloads](https://img.shields.io/npm/dm/@ajora/react-native.svg)](https://www.npmjs.com/package/@ajora/react-native)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-ready-3178C6.svg)](https://www.typescriptlang.org/)

[Documentation](https://github.com/habasefa/ajora/tree/master/docs) ·
[Quick start](https://github.com/habasefa/ajora/blob/master/docs/getting-started.md) ·
[API reference](https://github.com/habasefa/ajora/blob/master/docs/api-reference.md) ·
[Examples](https://github.com/habasefa/ajora/tree/master/example-app)

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/chat.png" alt="Ajora chat on Android: a question and a formatted answer" width="360" />

</div>

Ajora gives mobile teams a customizable chat interface, streaming agent state,
frontend tools, human-in-the-loop interactions, and mobile-focused behavior
without rebuilding conversation UI from scratch.

## Why Ajora

- **Starts in minutes:** one component, a demo without a server, and a command
  that sets up the app and one that finds what is wrong with it.
- **Feels native:** text that streams evenly, questions that go to the top, the
  keyboard, drafts, history, attachments and voice.
- **Shows what the agent does:** steps, thoughts, sources, cards, and questions
  that the user can answer.
- **Survives phones:** an answer goes on after a lost connection or a closed app.
- **Yours at every level:** a theme, slots for each part, or only the conversation
  with `useChat` and a design of your own.
- **A server to go with it:** [`@ajora/server`](https://www.npmjs.com/package/@ajora/server)
  runs your agents and keeps the chats. Other servers for AG-UI or CopilotKit work
  too.

## Install

```bash
npx expo install @ajora/react-native
npx ajora init
npx expo run:android # or run:ios
```

`init` installs the packages that Ajora is built on, configures the app and creates
a chat screen. Later, `npx ajora doctor` finds what is missing or wrong.

## Quick start

```tsx
import { Ajora } from "@ajora/react-native";

export default function AssistantScreen() {
  return <Ajora demo />;
}
```

The demo answers from a script on the phone. With your server, and the token of the
user who is signed in:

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
      theme={{ colors: { primary: "#1F6F54" } }}
      chat={{ labels: { chatEmptyStateTitle: "How can I help?" } }}
    />
  );
}
```

No server yet? `npx ajora init --server` creates one.

This package used to be called `react-native-ajora`:
[how to move](https://github.com/habasefa/ajora/blob/master/docs/upgrading.md#from-react-native-ajora).

## With coding agents

`npx ajora skill` puts instructions for coding agents, such as Claude Code, into
your project: one way for each task, the guides of the version you have, and what
never to do. Run it again after an update.

## Core concepts

| Piece            | Responsibility                                                                  |
| ---------------- | ------------------------------------------------------------------------------- |
| `Ajora`          | A complete chat: the two below, with everything around them.                    |
| `AjoraProvider`  | Connects the app to your runtime and owns shared agent/tool state.              |
| `AjoraChat`      | Loads the agent, connects a thread, renders messages, and sends turns.          |
| Hooks            | Attach context, tools, suggestions, rendering, threading, and history behavior. |
| Slots and themes | Replace or style the default UI without forking the package.                    |

Read [Core concepts](https://github.com/habasefa/ajora/blob/master/docs/core-concepts.md)
for the runtime lifecycle and the relationship between agents, threads, and
models.

## Documentation

| Guide                                                                                      | What it covers                                                  |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| [Getting started](https://github.com/habasefa/ajora/blob/master/docs/getting-started.md)   | Complete Expo and bare React Native setup                       |
| [Core concepts](https://github.com/habasefa/ajora/blob/master/docs/core-concepts.md)       | Providers, runtime transports, agents, threads, and models      |
| [Chat UI](https://github.com/habasefa/ajora/blob/master/docs/chat-ui.md)                   | Chat variants, slots, callbacks, history, and suggestions       |
| [Draw it yourself](https://github.com/habasefa/ajora/blob/master/docs/own-ui.md)           | The conversation without an interface                           |
| [Voice input](https://github.com/habasefa/ajora/blob/master/docs/voice.md)                 | A microphone in the composer                                    |
| [Hooks and tools](https://github.com/habasefa/ajora/blob/master/docs/hooks-and-tools.md)   | Agent context, frontend tools, rendering, and human-in-the-loop |
| [Theming](https://github.com/habasefa/ajora/blob/master/docs/theming-and-customization.md) | Presets, custom themes, style overrides, and attachments        |
| [API reference](https://github.com/habasefa/ajora/blob/master/docs/api-reference.md)       | Public components, props, hooks, and return values              |
| [Troubleshooting](https://github.com/habasefa/ajora/blob/master/docs/troubleshooting.md)   | Setup, networking, Metro, native build, and runtime issues      |
| [Upgrading](https://github.com/habasefa/ajora/blob/master/docs/upgrading.md)               | What to change between versions                                 |

Release history is recorded in [CHANGELOG.md](https://github.com/habasefa/ajora/blob/master/packages/react-native/CHANGELOG.md).

## Examples

The [`example-app`](https://github.com/habasefa/ajora/tree/master/example-app)
shows the same chat in three looks: the default, a brand of its own, and a terminal
drawn from scratch.

## Compatibility

| Requirement  | Supported baseline              |
| ------------ | ------------------------------- |
| Node.js      | 20 or newer                     |
| React Native | 0.81 or newer                   |
| React        | 19                              |
| Expo         | SDK 54 or newer; not in Expo Go |

## Contributing

Issues, examples, and pull requests are welcome. Read
[CONTRIBUTING.md](https://github.com/habasefa/ajora/blob/master/CONTRIBUTING.md)
before opening a PR and use the repository templates to include a focused
reproduction or a complete change description.

For security-sensitive reports, follow [SECURITY.md](https://github.com/habasefa/ajora/blob/master/SECURITY.md).

## License

[MIT](https://github.com/habasefa/ajora/blob/master/LICENSE) ©
[Habtamu Asefa](https://github.com/habasefa)
