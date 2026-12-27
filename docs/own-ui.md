# Draw the chat yourself

Three levels, from least to most work. Start with the first that is enough.

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/own.webp" alt="A chat that looks like a terminal, with green text on black" width="260" />

## 1. Keep the chat, replace a part

Every part of `AjoraChat` is a slot that takes your component. See
[Chat UI](chat-ui.md#slots).

## 2. Arrange the parts

`AjoraChatView` and the smaller parts, such as `AjoraChatInput`,
`AjoraChatMessageView` and `AjoraApprovalCard`, are exported, and get what they
show as props. The [API reference](api-reference.md#building-blocks) lists them.

## 3. Use the conversation, draw everything

`useChat` has a conversation and nothing to look at:

```tsx
import { AjoraProvider, useChat } from "@ajora/react-native";
import { useState } from "react";
import { Button, FlatList, Text, TextInput } from "react-native";

export default function App() {
  return (
    <AjoraProvider runtimeUrl={process.env.EXPO_PUBLIC_AJORA_URL}>
      <Chat />
    </AjoraProvider>
  );
}

function Chat() {
  const { messages, send, stop, isRunning, error, retry } = useChat();
  const [text, setText] = useState("");

  return (
    <>
      <FlatList
        inverted
        data={[...messages].reverse()}
        keyExtractor={({ id }) => id}
        renderItem={({ item }) =>
          typeof item.content === "string" ? <Text>{item.content}</Text> : null
        }
      />
      {error ? <Button title="Try again" onPress={retry} /> : null}
      <TextInput value={text} onChangeText={setText} />
      <Button
        title={isRunning ? "Stop" : "Send"}
        onPress={() => {
          if (isRunning) return stop();
          setText("");
          void send(text);
        }}
      />
    </>
  );
}
```

| `useChat()` returns   |                                                                 |
| --------------------- | --------------------------------------------------------------- |
| `messages`            | For showing: text appears at an even pace while it arrives      |
| `send(content)`       | Sends text, or an array of text and file parts. Never rejects   |
| `isRunning`, `stop()` | Whether an answer is due, and how to end it                     |
| `error`, `retry()`    | An [`AjoraError`](error-handling.md), and doing it again        |
| `regenerate(id?)`     | Another answer in place of this one, or of the last one         |
| `interrupts`          | What the agent [asks](approvals.md) before it goes on           |
| `answer(id, payload)` | `{ approved: true }` for an approval, else what the schema asks |
| `cancel(id)`          | The user does not want to answer                                |
| `threadId`            | The conversation: the one you passed, or a new one              |

Messages have a `role`: `user`, `assistant`, `reasoning` (what the agent thought),
`tool` (the result of a call in `toolCalls` of an assistant message) and
`activity` (a card, such as the sources of an answer). Show the ones you know, and
skip the rest.

What the ready-made chat does and `useChat` leaves to you:

- earlier messages of a thread: add [`useHistory`](threads.md#load-history-yourself)
  with the same `agentId` and `threadId`;
- drafts, queued messages and editing;
- formatting, scrolling, the keyboard and accessibility labels.

Do not show `AjoraChat` and `useChat` for the same agent at the same time.

The [example app](../example-app/looks/OwnLook.tsx) has a complete one.
