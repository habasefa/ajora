<div align="center">

# @ajora/react-native

**AI agent chat for React Native and Expo.**

[![npm](https://img.shields.io/npm/v/@ajora/react-native.svg)](https://www.npmjs.com/package/@ajora/react-native)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/habasefa/ajora/blob/master/LICENSE)

[Get started](https://github.com/habasefa/ajora/blob/master/docs/getting-started.md) ·
[Documentation](https://github.com/habasefa/ajora/blob/master/docs/README.md) ·
[API reference](https://github.com/habasefa/ajora/blob/master/docs/api-reference.md) ·
[Example app](https://github.com/habasefa/ajora/tree/master/example-app)

</div>

<p align="center">
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/streaming.webp" alt="An answer being written: first the text, then a list and a table" width="250" />
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/approval-dark.webp" alt="The agent asks before it deletes a file, with the buttons Approve and Decline" width="250" />
  <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/tools-light.webp" alt="An answer with the steps of the agent above it and its sources below" width="250" />
</p>

A native chat between your users and your agent. It streams answers, shows what the agent does, asks before something happens, and
goes on after a lost connection. Use it as it is, give it your brand, or take only the conversation and draw the rest.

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

With your server, and the token of the user who is signed in:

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

No server yet? `npx ajora init --server` creates one with [`@ajora/server`](https://www.npmjs.com/package/@ajora/server). Something does
not work? `npx ajora doctor` says what is wrong and how to fix it.

## What you get

|                                 |                                                                                                                                                                                                                                                                                                |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Streaming that reads well**   | Text appears at an even pace. Markdown with tables, code and LaTeX is drawn natively. A new question moves to the top, with its answer below it.                                                                                                                                               |
| **You see what the agent does** | Steps, thoughts and sources, to be opened. A tool can have a [card of your own](https://github.com/habasefa/ajora/blob/master/docs/hooks-and-tools.md#a-card-for-a-tool).                                                                                                                      |
| **The agent asks first**        | [Approvals](https://github.com/habasefa/ajora/blob/master/docs/approvals.md), choices and questions, enforced by the server and still open after a restart.                                                                                                                                    |
| **Made for phones**             | An answer [goes on](https://github.com/habasefa/ajora/blob/master/docs/offline-and-resume.md) after a lost connection or a closed app, and the agent is never asked twice. Drafts are kept.                                                                                                    |
| **The whole composer**          | [Photos and files](https://github.com/habasefa/ajora/blob/master/docs/attachments.md), [voice](https://github.com/habasefa/ajora/blob/master/docs/voice.md), editing a question, and sending the next one during an answer.                                                                    |
| **Yours at every level**        | A [theme](https://github.com/habasefa/ajora/blob/master/docs/theming-and-customization.md), [slots](https://github.com/habasefa/ajora/blob/master/docs/chat-ui.md#slots) for each part, or [`useChat`](https://github.com/habasefa/ajora/blob/master/docs/own-ui.md) and a design of your own. |
| **A server to go with it**      | [`@ajora/server`](https://github.com/habasefa/ajora/blob/master/docs/server.md) signs users in, runs your agents and keeps each chat private. [Postgres](https://github.com/habasefa/ajora/blob/master/docs/postgres.md) shares them between servers.                                          |

## Let the agent use your app

```tsx
import { Ajora, useApproval, useFrontendTool } from "@ajora/react-native";
import { Linking } from "react-native";
import { z } from "zod";

function Tools() {
  useFrontendTool({
    name: "open_order",
    description: "Open an order on the account screen",
    parameters: z.object({ orderId: z.string() }),
    handler: async ({ orderId }) => {
      await Linking.openURL(`myapp://orders/${orderId}`);
      return { opened: true };
    },
  });
  useApproval({
    name: "ask_to_clear_cart",
    description: "Ask the user before emptying the cart",
    title: "Empty your cart?",
    isDestructive: true,
  });
  return null;
}

export default function AssistantScreen() {
  return (
    <Ajora url="https://example.com/api/ajora">
      <Tools />
    </Ajora>
  );
}
```

## Guides

|                 |                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Set up**      | [Getting started](https://github.com/habasefa/ajora/blob/master/docs/getting-started.md) · [Core concepts](https://github.com/habasefa/ajora/blob/master/docs/core-concepts.md) · [Server](https://github.com/habasefa/ajora/blob/master/docs/server.md) · [Postgres](https://github.com/habasefa/ajora/blob/master/docs/postgres.md)                                             |
| **Design**      | [Chat UI](https://github.com/habasefa/ajora/blob/master/docs/chat-ui.md) · [Theming](https://github.com/habasefa/ajora/blob/master/docs/theming-and-customization.md) · [Draw it yourself](https://github.com/habasefa/ajora/blob/master/docs/own-ui.md) · [Localization and accessibility](https://github.com/habasefa/ajora/blob/master/docs/localization-and-accessibility.md) |
| **Agents**      | [Tools and generative UI](https://github.com/habasefa/ajora/blob/master/docs/hooks-and-tools.md) · [Approvals](https://github.com/habasefa/ajora/blob/master/docs/approvals.md) · [Attachments](https://github.com/habasefa/ajora/blob/master/docs/attachments.md) · [Voice](https://github.com/habasefa/ajora/blob/master/docs/voice.md)                                         |
| **Reliability** | [Threads and history](https://github.com/habasefa/ajora/blob/master/docs/threads.md) · [Offline and drafts](https://github.com/habasefa/ajora/blob/master/docs/offline-and-resume.md) · [Errors](https://github.com/habasefa/ajora/blob/master/docs/error-handling.md) · [Performance](https://github.com/habasefa/ajora/blob/master/docs/performance.md)                         |
| **Reference**   | [API](https://github.com/habasefa/ajora/blob/master/docs/api-reference.md) · [Troubleshooting](https://github.com/habasefa/ajora/blob/master/docs/troubleshooting.md) · [Upgrading](https://github.com/habasefa/ajora/blob/master/docs/upgrading.md) · [Changelog](https://github.com/habasefa/ajora/blob/master/packages/react-native/CHANGELOG.md)                              |

**With a coding agent:** `npx ajora skill` teaches Claude Code, Codex and others to work with the version that you have installed.
[How to use it](https://github.com/habasefa/ajora/blob/master/docs/coding-agents.md).

**From `react-native-ajora`:** this is the same library under a new name. [How to move](https://github.com/habasefa/ajora/blob/master/docs/upgrading.md#from-react-native-ajora).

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
  real device. There is one [known gap on iPhone](https://github.com/habasefa/ajora/blob/master/docs/localization-and-accessibility.md#known-limits).
- Speed has not been measured on low-cost phones yet. There is a
  [test](https://github.com/habasefa/ajora/blob/master/docs/performance.md#measure) that you can run on yours.
- Regenerating an answer replaces it. Users cannot switch between versions of an answer.
- With `@ajora/server`, users can attach photos. PDFs and other files are
  [not passed on to the model](https://github.com/habasefa/ajora/blob/master/docs/attachments.md#limits).

## License

[MIT](https://github.com/habasefa/ajora/blob/master/LICENSE) © [Habtamu Asefa](https://github.com/habasefa)
