# Offline, reconnecting and drafts

Phones lose their connection, and people close apps. This is what the chat does then.
Except for storing drafts, all of it works without any setup.

| What happens                           | What the user sees                                                     |
| -------------------------------------- | ---------------------------------------------------------------------- |
| No connection when sending             | The message is back in the text box, with a short explanation          |
| The connection breaks during an answer | "Reconnecting…", then the answer goes on where it stopped              |
| The app goes to the background         | The same. The server goes on writing                                   |
| The app is closed during an answer     | The finished answer, or the rest of it, when the chat is opened again  |
| The app is closed with a draft         | The draft, if you set [`storage`](#keep-drafts-when-the-app-is-closed) |
| The app is closed with a question open | The question, still waiting. See [Approvals](approvals.md)             |

The chat itself is not stored on the phone. Without a connection, an earlier chat cannot be
opened.

## Going on with an answer

An answer does not depend on the app being there: the server writes and stores it either way.
When the connection breaks, the app joins the answer again.

- It waits a moment longer after each attempt, 5 seconds at most, and tries at once when the
  app comes back to the screen.
- It goes on from the character where it stopped. If the answer was finished meanwhile, it
  comes from the history.
- **The agent is never asked twice**, so no tool runs again.
- After about a minute and a half without success, the error `interrupted` shows. "Try again"
  first fetches the answer that the server may have finished, and asks again only if there is
  none.
- A connection that died without an error, for example after a change of networks, is noticed
  after 40 seconds, or within 2 when the app was in the background.

This needs [`@ajora/server`](server.md), or a server with the same `connect` route and
heartbeats. With the in-memory runner it works until the server restarts; with
[Postgres](postgres.md) also after that, and from any of your servers.

For an interface of your own, `useIsReconnecting` says when to show it:

```tsx
import { useIsReconnecting } from "@ajora/react-native";
import { Text } from "react-native";

export function ConnectionNotice() {
  return useIsReconnecting() ? <Text>Reconnecting…</Text> : null;
}
```

## Sending while an answer arrives

The next message can be written and sent during an answer. It waits above the text box, where
it can be edited or removed, and is sent once the answer is finished. After an error or Stop
it goes back to the text box.

## Keep drafts when the app is closed

Give Ajora a place to store them:

```tsx
import { Ajora } from "@ajora/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSession } from "./session";

export default function AssistantScreen() {
  const { user, getAccessToken } = useSession();
  return (
    <Ajora
      key={user.id}
      url={process.env.EXPO_PUBLIC_AJORA_URL}
      getToken={getAccessToken}
      provider={{ storage: AsyncStorage, storageKey: `ajora:${user.id}` }}
    />
  );
}
```

Anything with `getItem`, `setItem` and `removeItem` fits, whether it answers at once or with a
promise. `expo-sqlite/kv-store` does too.

- Each thread has its own draft, with its text and attachments. New chats of an agent share
  one, because a new chat has no lasting ID yet. The 50 drafts that changed last are kept.
- A message that was being sent when the app was closed is looked up on the server when its
  thread is opened again. If the server does not have it, it goes back to the text box. It is
  never sent again without the user.
- An attachment whose upload was cut off is shown as failed, with a retry.

What the user typed is stored unencrypted, unless your storage encrypts it. Put the user's ID
in `storageKey` if several people can sign in on one phone, and remove that key from the
storage when they sign out.

An app that controls the composer's `value` itself has to keep the draft itself, and has no
waiting messages: the text is then its own.

## Next

- [What the chat says when something fails](error-handling.md), and how to report it.
