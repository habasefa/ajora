# Core concepts

Ajora has two halves. The app shows the conversation. The server runs the agent and keeps the chats.
They talk [AG-UI](https://docs.ag-ui.com/), an open protocol of streamed events, so each half also works
with someone else's other half.

```text
 Your app                                 Your server
┌──────────────────────────┐             ┌──────────────────────────────┐
│ Ajora                    │   AG-UI     │ @ajora/server                │
│  ├ AjoraProvider         │ ──────────▶ │  ├ authenticate: who asks?   │
│  │   connection, tools   │  question   │  ├ agents: "default", …      │
│  └ AjoraChat             │ ◀────────── │  │    └ your model and tools │
│      messages, composer  │   events    │  └ runner: keeps the chats   │
└──────────────────────────┘             └──────────────────────────────┘
```

| The app is responsible for               | The server is responsible for              |
| ---------------------------------------- | ------------------------------------------ |
| How the chat looks                       | Models, their keys, and what they are told |
| Tools that use the phone or your screens | Tools that change data                     |
| The user's token                         | Checking it, and whose chat it is          |
| Drafts                                   | Messages, titles, and answers in progress  |

## The parts of the app

`Ajora` is a whole chat. It is made of parts that you can also place yourself:

- `AjoraProvider` holds the connection, the tools and what the agent knows of your app. Every hook of
  Ajora needs one above it.
- `AjoraThemeProvider` has the colors and the type.
- `AjoraChat` shows one conversation. `AjoraPopup` and `AjoraSidebar` show the same in a modal and in a
  bottom sheet.

Use `Ajora` for one chat screen, and the parts for more than one, or for a popup or a sheet.
[Getting started](getting-started.md#more-than-one-chat-screen) has the code. Never put `Ajora` inside an
`AjoraProvider`: it brings its own.

## Agents

An agent is an assistant on your server with an ID, a model, instructions and tools. `agentId` says which
one the chat talks to:

```tsx
<AjoraChat agentId="support" />
```

Without it, that is the agent called `default`. The ID must exist on the server, and upper and lower case
matter. Tools and cards can be limited to one agent with an `agentId` of their own.

## Threads

A thread is one conversation, with an ID. It belongs to the user who started it. Without a `threadId`, the
chat starts a new one; with it, it opens that one:

```tsx
<AjoraChat threadId="3f0c1a52-7c5e-4c0b-9a53-0f1b9d1f7a11" />
```

[Threads and history](threads.md) shows how to list, rename and delete them.

## Runs

A run is one answer: from the question to the end of the text, with all the tool calls between. A thread has
one run at a time. A run belongs to the server and goes on when the app is gone, which is why an answer
[survives a lost connection](offline-and-resume.md).

A run ends in one of four ways: it is finished, it failed, the user stopped it, or the agent
[asks the user something](approvals.md) and goes on with the answer in a new run.

When the agent calls a tool of the app, the app sends the result back in a new run by itself, up to 25 times
in a row. `maxFollowUpRuns` on the provider changes that.

## Messages

`agent.messages` has the whole conversation. Each message has a `role`:

| Role        | What it is                                      |
| ----------- | ----------------------------------------------- |
| `user`      | Text, or an array of text and file parts        |
| `assistant` | Text, and `toolCalls`                           |
| `tool`      | The result of one of those calls                |
| `reasoning` | What the agent thought, if your server sends it |
| `activity`  | A card, such as the sources of an answer        |

Newer versions can add roles. Skip those that you do not know.

## Models

If the server lists `models`, the app can choose one of them for each answer:

```tsx
import { Ajora } from "@ajora/react-native";
import { useState } from "react";

const models = [
  { id: "fast", name: "Fast", provider: "openai" },
  { id: "smart", name: "Thorough", provider: "anthropic" },
];

export default function AssistantScreen() {
  const [modelId, setModelId] = useState("fast");
  return (
    <Ajora
      url={process.env.EXPO_PUBLIC_AJORA_URL}
      chat={{
        modelId,
        inputProps: {
          models,
          selectedModelId: modelId,
          onModelSelect: (model) => setModelId(model.id),
        },
      }}
    />
  );
}
```

The server gets the ID as `model` in `forwardedProps` of the run. What to do with it, and whether this user may
use that model, is for your server to decide, for example in
[`beforeRun`](postgres.md#limits-billing-and-moderation).

Without a `modelId`, the app takes a model that your server lists with `tier: "free"`, else the first one.

## Keep drafts when the app is closed

This moved to [Offline, reconnecting and drafts](offline-and-resume.md#keep-drafts-when-the-app-is-closed).

## Other servers

`runtimeUrl`, or `url` of `Ajora`, can also point to a CopilotKit runtime or another server with the same routes.
If it has one address for everything instead of a route for each task, set `useSingleEndpoint` on the provider.
Reconnecting, the list of threads, questions of the agent and voice need what `@ajora/server` has, so try those
against your server before you rely on them.

## Next

- [Set up the chat](chat-ui.md).
- [Let the agent use your app](hooks-and-tools.md).
