---
name: ajora
description: Add, change or fix an AI agent chat in a React Native or Expo app with @ajora/react-native, and its server with @ajora/server. Use it when the project has, or should get, an Ajora chat, assistant screen, agent tools, approvals, voice input or chat history.
---

# Ajora

Ajora is an agent chat for React Native (`@ajora/react-native`) and the server that
runs the agent (`@ajora/server`, `@ajora/postgres`). These instructions belong to
the installed version, so prefer them to what you remember.

## Work like this

1. Look: is `@ajora/react-native` installed, and is there a chat already? Run
   `npx ajora doctor --json` and `npx tsc --noEmit`, to know what was wrong before.
2. Do the task the way the table says. Read the reference before you write code.
3. Always finish with both, and fix what they find:

   ```bash
   npx ajora doctor --json
   npx tsc --noEmit
   ```

`doctor` prints `{ ok, checks: [{ id, status, message, fix }] }`; `fix` says what to
do for each `error` and `warning`. With a server that is running, add `--chat`.

## One way for each task

| Task                                     | Do this                                                                               | Read                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------- |
| Add a chat to an app                     | `npx expo install @ajora/react-native`, then `npx ajora init`                          | `references/getting-started.md`    |
| Try it without a server                  | `<Ajora demo />`                                                                      | `references/getting-started.md`    |
| Connect a server                         | `npx ajora init --url <url>`, then `<Ajora url={process.env.EXPO_PUBLIC_AJORA_URL}>`   | `references/getting-started.md`    |
| Create a server                          | `npx ajora init --server`, then replace the agent                                      | `references/server.md`             |
| Sign users in                            | `getToken` on `Ajora`, `authenticate` on the server                                    | both of the above                  |
| Let the agent use the app                | `useFrontendTool` in a component inside `<Ajora>`                                      | `references/hooks-and-tools.md`    |
| Show a tool's result as a card           | `renderToolCalls` with `defineToolCallRenderer`                                        | `references/hooks-and-tools.md`    |
| Show a card without a tool               | `renderActivityMessages`                                                              | `references/hooks-and-tools.md`    |
| Ask before something happens             | On the server: an interrupt, shown by itself. In the app: `useApproval`                | `references/hooks-and-tools.md`    |
| Ask the user something else              | `useHumanInTheLoop`                                                                   | `references/hooks-and-tools.md`    |
| Tell the agent about the app             | `useAgentContext`                                                                     | `references/hooks-and-tools.md`    |
| Change colors and type                   | `theme` on `Ajora`                                                                    | `references/theming-and-customization.md` |
| Change texts, or translate               | `chat={{ labels }}`                                                                   | `references/chat-ui.md`            |
| Replace a part of the chat               | Its slot in `chat`                                                                    | `references/chat-ui.md`            |
| Popup or bottom sheet                    | `AjoraPopup` or `AjoraSidebar` inside `AjoraProvider`                                  | `references/chat-ui.md`            |
| Design the whole screen                  | `useChat`                                                                             | `references/own-ui.md`             |
| Photos and files                         | `provider={{ uploadAttachment }}`                                                     | `references/theming-and-customization.md` |
| Voice input                              | `VoiceInput` from `@ajora/react-native/voice`                                          | `references/voice.md`              |
| Keep drafts when the app is closed       | `provider={{ storage: AsyncStorage }}`                                                | `references/core-concepts.md`      |
| List earlier chats                       | `useThreads`, and `threadId` on `Ajora`                                                | `references/hooks-and-tools.md`    |
| Report or reword errors                  | `provider={{ onError }}`, `chat={{ describeError }}`                                   | `references/error-handling.md`     |
| Upgrade                                  | The server first, then the app                                                        | `references/upgrading.md`          |
| Something does not work                  | `npx ajora doctor`, then the list of symptoms                                          | `references/troubleshooting.md`    |

For the exact props and types, read `references/api-reference.md`, or the type
definitions in `node_modules/@ajora/react-native/lib`.

## Limits

- **No secrets in the app.** Everything in `EXPO_PUBLIC_…` and in the app's code can
  be read by its users. Keys of models and databases belong on the server.
- **Do not skip sign-in.** `allowAnonymousInDevelopment` is for a developer's own
  computer. Never set `NODE_ENV=development` on a public server to get past it, and
  never return a fixed user from `authenticate`. If you do not know how the app
  signs its users in, ask.
- **An approval in the app is not a permission.** The model passes the answer on. For
  payments, deleting or sending, let the server ask with an interrupt.
- **Do not invent props.** If a prop is not in the reference or the types, it does
  not exist, and `tsc` will say so. Do not silence it with `any` or `@ts-ignore`.
- **Import from `@ajora/react-native` only**, or from `/voice`. Not from `/src` or
  `/lib`.
- **Do not edit `ios/` or `android/`** if git ignores them: they are made from
  `app.json`. Change that, and build again.
- **Expo Go cannot run it.** Use `npx expo run:ios` or `run:android`.

## Mistakes to avoid

- `Ajora` inside another `AjoraProvider`. `Ajora` has its own; use `AjoraChat` there.
- A `SafeAreaView` around `Ajora`. It leaves out the system bars by itself.
- Arrays of renderers, or components for slots, made inside a component. Put them
  outside of it, or they lose their state with each redraw.
- `"react-native-worklets/plugin"` in the Babel config of an Expo app. Expo adds it.
- `localhost` as the address of the server on a phone or the Android emulator.
- `AjoraChat` and `useChat` for the same agent at the same time.
- A `value` for the composer only to keep a draft. Use `storage`.

## Tell the user

What you changed, how to open the chat, whether the app has to be built again, and
what you could not check, such as how it looks on a phone.
