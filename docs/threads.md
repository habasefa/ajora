# Threads and history

A thread is one conversation. Its messages are on the server, so a user finds them again
on another phone or after installing the app again.

## Open a chat

Without a `threadId`, a new chat starts. With one, the chat loads its latest messages, and
earlier ones when the user asks for them:

```tsx
import { Ajora } from "@ajora/react-native";

export function ChatScreen({ threadId }: { threadId?: string }) {
  return <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} threadId={threadId} />;
}
```

Another `threadId` switches the chat. An answer that is still being written goes on on the
server, and is joined again when the user comes back.

If you make the ID of a new chat yourself, say so with `chat={{ isNewThread: true }}`.
It then opens on the empty state instead of the loading state.

## List earlier chats

Ajora has no screen for this, because it belongs to the navigation of your app.
`useThreads` has the data. It needs an `AjoraProvider` above it:

```tsx
import { useThreads } from "@ajora/react-native";
import { FlatList, Pressable, Text } from "react-native";

export function ChatList({
  userId,
  onOpen,
}: {
  userId: string;
  onOpen: (threadId: string) => void;
}) {
  const { threads, isLoading, hasMore, loadMore, reload } = useThreads({
    resourceId: userId,
  });
  return (
    <FlatList
      data={threads}
      keyExtractor={({ id }) => id}
      refreshing={isLoading}
      onRefresh={reload}
      onEndReached={hasMore ? loadMore : undefined}
      renderItem={({ item }) => (
        <Pressable accessibilityRole="button" onPress={() => onOpen(item.id)}>
          <Text>{item.title}</Text>
        </Pressable>
      )}
    />
  );
}
```

The chat used last comes first. A chat that nobody has written in is not listed.

`resourceId` is for servers that list chats by an ID from the app. `@ajora/server` does not
rely on it: it always lists the chats of the signed-in user. Pass the user's ID in both
cases, since the list loads again when it changes.

## Rename and delete

`useThreads` lists and creates. For the rest, call the
[routes of the server](server.md#routes), then `reload()`:

```ts
import { useSession } from "./session";

const url = process.env.EXPO_PUBLIC_AJORA_URL;

export function useThreadActions() {
  const { getAccessToken } = useSession();
  const send = async (threadId: string, method: string, body?: object) => {
    const response = await fetch(
      `${url}/threads/${encodeURIComponent(threadId)}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${await getAccessToken()}`,
          "Content-Type": "application/json",
        },
        body: body && JSON.stringify(body),
      },
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  };
  return {
    rename: (id: string, title: string) => send(id, "PATCH", { title }),
    remove: (id: string) => send(id, "DELETE"),
  };
}
```

If the open chat is deleted, give the chat screen a new `threadId` too.

Titles come from [`generateTitle`](postgres.md#titles) on the server, or from the app.
`metadata` holds details of your own, such as a folder.

## Load history yourself

`AjoraChat` does this by itself. [`useChat`](own-ui.md) does not, so add `useHistory` to it,
with the same `agentId` and `threadId`:

```tsx
import { useHistory } from "@ajora/react-native";
import { Button } from "react-native";

export function LoadEarlier({ threadId }: { threadId: string }) {
  const { hasMore, isLoadingMore, loadMore } = useHistory({
    threadId,
    pageSize: 40,
  });
  return hasMore ? (
    <Button
      title={isLoadingMore ? "Loading…" : "Load earlier"}
      disabled={isLoadingMore}
      onPress={() => void loadMore()}
    />
  ) : null;
}
```

The messages go into the agent, so `useChat` and `useAgentMessages` have them too. A
`threadId` of `null` loads nothing.

## Versions of an answer

"Regenerate" replaces an answer, and editing a question replaces it and everything after it.
The earlier version is not kept, and there is no way to switch between versions. The
message components have props for it (`numberOfBranches`, `onSwitchToBranch`), but you would
have to keep the versions yourself.
