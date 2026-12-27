<div align="center">

# Ajora

**AI agent chat for React Native and Expo, from the screen to the server.**

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/chat.png" alt="Ajora chat on Android: a question and a formatted answer" width="360" />

</div>

Ajora follows [semantic versioning](https://semver.org): what can break your app only
comes in a major version.

| Package                                        | What it does                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| [`@ajora/react-native`](packages/react-native) | Chat UI, hooks and tools for your app. Was `react-native-ajora`.    |
| [`@ajora/server`](packages/server)             | Runs your agents, streams their answers, keeps chats to their owner |
| [`@ajora/postgres`](packages/postgres)         | Keeps those chats in Postgres, shared by all your servers           |

They talk [AG-UI](https://docs.ag-ui.com/), an open protocol, so each side also
works alone: the app with any CopilotKit-compatible runtime, the server with any
AG-UI client.

## Start

In an Expo app:

```bash
npx expo install @ajora/react-native
npx ajora init
npx expo run:android # or run:ios
```

That is a chat that answers from a script on the phone, without a server, model or
key. With your own agent it becomes:

```tsx
import { Ajora } from "@ajora/react-native";

export default function AssistantScreen() {
  return <Ajora url="https://example.com/api/ajora" />;
}
```

1. [Add it to your app](docs/getting-started.md).
2. [Run your agent](packages/server/README.md) on a server.
3. [Change how it looks](docs/chat-ui.md), or [draw it yourself](docs/own-ui.md).

[All guides](docs/README.md) · [Example app](example-app): one chat in three looks

Using a coding agent? `npx ajora skill` teaches it Ajora.

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). Report
security problems as [SECURITY.md](SECURITY.md) describes.

## License

[MIT](LICENSE) © [Habtamu Asefa](https://github.com/habasefa)
