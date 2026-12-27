# Getting started

A working chat in an Expo app takes three commands. It needs no server, model or
key: answers come from a script on the phone until you connect your own agent.

You need Node.js 20 or newer (22 for the server), Expo SDK 54 or newer (React Native 0.81+), and Xcode or Android
Studio, because Ajora has native code and does not run in Expo Go.

No app yet?

```bash
npx create-expo-app@latest my-app
cd my-app
```

## 1. Add Ajora

In the folder of your app:

```bash
npx expo install @ajora/react-native
npx ajora init
npx expo run:android # or run:ios
```

`init` installs the packages that Ajora is built on, in the versions that fit your Expo SDK. It adds the icon font
and dark mode to `app.json`, and creates a screen: the route `/assistant` with Expo Router, else
`AssistantScreen.tsx`. It changes nothing that is there already, and you can run it again.

Most templates set `"userInterfaceStyle": "light"` in `app.json`. `init` leaves that alone, so the chat stays light until
you change it to `"automatic"`.

`run:android` and `run:ios` make a development build. After that, `npx expo start` is enough until you add another
package with native code.

The screen is short:

```tsx
import { Ajora } from "@ajora/react-native";

export default function AssistantScreen() {
  return <Ajora demo />;
}
```

Open it with a link, such as `<Link href="/assistant">Ask</Link>`, or show `<AssistantScreen />` in your `App.tsx`.

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/demo-light.webp" alt="The demo right after the setup. It says: How can I help you today?" width="260" />

`Ajora` fills the space it gets and brings everything around the chat: gestures,
safe area, keyboard, theme and connection.

## 2. Connect a server

No server yet? This creates a small one in `ajora-server/`, which repeats what you
write:

```bash
npx ajora init --server
cd ajora-server && npm install && npm run dev
```

Then give the app its address, as your phone sees it:

```bash
npx ajora init --url http://192.168.1.20:3000/api/ajora
```

| Where the app runs | Address of your computer               |
| ------------------ | -------------------------------------- |
| iOS Simulator      | `localhost`                            |
| Android emulator   | `10.0.2.2`                             |
| Phone              | its address in your network, or tunnel |

And use it instead of `demo`:

```tsx
import { Ajora } from "@ajora/react-native";

export default function AssistantScreen() {
  return <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} />;
}
```

Restart `npx expo start` after a change of the address, because it is built into the app.

The agent is in `ajora-server/agent.js`. [Server](server.md#agents) shows how to put your own there, with Mastra, over
HTTP or in plain code.

## 3. Sign users in

The server has to know who is asking, because a chat belongs to the user who
started it. On the server, [`authenticate`](server.md#sign-in) reads a token. In the app, `getToken` gives it the
one of the user who is signed in:

```tsx
import { Ajora } from "@ajora/react-native";
import { useSession } from "./session";

export default function AssistantScreen() {
  const { user, getAccessToken } = useSession();
  return (
    <Ajora
      key={user.id}
      url={process.env.EXPO_PUBLIC_AJORA_URL}
      getToken={getAccessToken}
    />
  );
}
```

`getToken` is called when the chat opens, when the app comes back to the
foreground, and when the server refuses a token. It may return a promise. With the
`key`, the next user on this phone starts with an empty chat.

Never put the key of a model provider into the app: everything in
`EXPO_PUBLIC_…`, and in the app itself, can be read by its users. Keys belong on
the server.

## 4. Check it

```bash
npx ajora doctor
```

It looks for missing or doubled packages, wrong versions, forgotten configuration
and a server that does not answer, and says how to fix each. With `--chat` it also
sends a message and checks that the answer arrives word by word. `--json` is for
scripts and [coding agents](coding-agents.md).

## Options worth knowing

```tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ajora } from "@ajora/react-native";

export default function AssistantScreen() {
  return (
    <Ajora
      url={process.env.EXPO_PUBLIC_AJORA_URL}
      theme={{ colors: { primary: "#1F6F54" } }}
      provider={{ storage: AsyncStorage }}
      chat={{
        labels: { chatEmptyStateTitle: "What are we cooking?" },
        starterSuggestions: [
          { title: "Something quick", message: "Dinner in 15 minutes?" },
        ],
      }}
    />
  );
}
```

`provider` takes everything that `AjoraProvider` accepts, and `chat` everything
that `AjoraChat` accepts. With `storage`,
[drafts](offline-and-resume.md#keep-drafts-when-the-app-is-closed) survive closing the app.

| Package                                     | Adds                                         |
| ------------------------------------------- | -------------------------------------------- |
| `react-native-enriched-markdown`            | Formatted answers. `init` installs it.       |
| `expo-audio`                                | [Voice input](voice.md)                      |
| `expo-haptics`                              | Vibration, with `preferences`                |
| `@react-native-async-storage/async-storage` | A `storage` for drafts                       |
| `zod`                                       | Schemas for [your tools](hooks-and-tools.md) |

## More than one chat screen

`Ajora` is made of parts that you can place yourself, for example to share the
connection between screens or to show the chat as a
[popup or sheet](chat-ui.md):

```tsx
import {
  AjoraChat,
  AjoraProvider,
  AjoraThemeProvider,
} from "@ajora/react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AjoraThemeProvider>
          <AjoraProvider runtimeUrl={process.env.EXPO_PUBLIC_AJORA_URL}>
            <AjoraChat agentId="default" safeAreaEdges={["top", "bottom"]} />
          </AjoraProvider>
        </AjoraThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

The first two are often in your app already. Here the token goes into `headers`,
and renewing it is up to you:

```tsx
<AjoraProvider
  runtimeUrl={runtimeUrl}
  headers={{ Authorization: `Bearer ${accessToken}` }}
>
  {children}
</AjoraProvider>
```

Ajora brings the keyboard provider, and a `BottomSheetModalProvider` for its
sheets if your app has none. Add one yourself only when you use `AjoraChatInput`
or a sheet on its own.

## Without Expo

An app made with the React Native CLI needs Expo's modules, but not Expo's tools:

```bash
npx install-expo-modules@latest
npx expo install @ajora/react-native
npx ajora init
```

Then:

1. `install-expo-modules` sets `babel-preset-expo` in `babel.config.js`, which has
   what Reanimated needs. If you keep another preset, add
   `"react-native-worklets/plugin"` as the last plugin, or
   `"react-native-reanimated/plugin"` for Reanimated 3.
2. Set up the [icon font](https://github.com/oblador/react-native-vector-icons)
   for `@react-native-vector-icons/ionicons`.
3. Run `npx pod-install` and build both apps again.

## Next steps

- [Run your own agent](server.md), and [keep the chats](postgres.md).
- [Change how the chat looks](theming-and-customization.md), or [draw it yourself](own-ui.md).
- [Let the agent use your app](hooks-and-tools.md), with [the user's approval](approvals.md).
- [What agents, threads and models are](core-concepts.md).
- Something does not work? [Troubleshooting](troubleshooting.md).
