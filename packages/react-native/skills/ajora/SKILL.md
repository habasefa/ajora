---
name: ajora
description: Add, change or fix an AI agent chat in a React Native or Expo app with @ajora/react-native, and its server with @ajora/server and @ajora/postgres. Use it when the project has, or should get, an AI chat or assistant screen, streaming answers, agent tools, approvals, attachments, voice input, chat history or theming of the chat, and when an Ajora chat does not connect, build or answer.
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

`doctor` prints `{ ok, version, checks: [{ id, status, message, fix }] }`. `status` is
`ok`, `warning` or `failed`, and `fix` says what to do. It exits with 1 when a check
failed. With a server that is running, add `--chat`.

If `@ajora/react-native` is not installed yet, `npx ajora` does not exist: install the
package first.

## Add a chat, from nothing

```bash
npx expo install @ajora/react-native
npx ajora init
```

`init` is not interactive. It installs the packages, edits `app.json` and creates the
route `/assistant` with Expo Router, else `AssistantScreen.tsx`. It does not link to the
screen, so do that yourself: a `<Link href="/assistant">`, a tab, or
`<AssistantScreen />` in `App.tsx`. If the config is `app.config.js` or `.ts`, it prints
what to add there; add it. It keeps a `"userInterfaceStyle": "light"` that the template has set;
change it to `"automatic"` for dark mode.

Check the result without a phone:

```bash
npx tsc --noEmit
npx expo export --platform ios --platform android --output-dir /tmp/ajora-export
```

Then the server, if there is none:

```bash
npx ajora init --server                 # creates ajora-server/, answers with an echo
cd ajora-server && npm install && npm run dev
```

Its agent is `ajora-server/agent.js`. In the app, replace `demo` with
`url={process.env.EXPO_PUBLIC_AJORA_URL}`, and save the address with
`npx ajora init --url http://<address of the computer>:3000/api/ajora`. `init` never
changes a screen that is there.

## One way for each task

| Task                                     | Do this                                                                               | Read                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------- |
| Add a chat to an app                     | `npx expo install @ajora/react-native`, then `npx ajora init`                          | `references/getting-started.md`    |
| Try it without a server                  | `<Ajora demo />`                                                                      | `references/getting-started.md`    |
| Connect a server                         | `npx ajora init --url <url>`, then `<Ajora url={process.env.EXPO_PUBLIC_AJORA_URL}>`   | `references/getting-started.md`    |
| Create a server                          | `npx ajora init --server`, then replace the agent                                      | `references/server.md`             |
| Keep chats after a restart               | `PostgresAgentRunner` as `runner`, with `migrate()` and `shutdown()`                   | `references/postgres.md`           |
| Limit or bill answers                    | `hooks.beforeRun` and `hooks.onSave` of `PostgresAgentRunner`                          | `references/postgres.md`           |
| Sign users in                            | `getToken` on `Ajora`, `authenticate` on the server                                    | both of the above                  |
| Let the agent use the app                | `useFrontendTool` in a component inside `<Ajora>`                                      | `references/hooks-and-tools.md`    |
| Show a tool's result as a card           | `renderToolCalls` with `defineToolCallRenderer`                                        | `references/hooks-and-tools.md`    |
| Show a card without a tool               | `renderActivityMessages`                                                              | `references/hooks-and-tools.md`    |
| Ask before something happens             | On the server: an interrupt, shown by itself. In the app: `useApproval`                | `references/approvals.md`          |
| Ask the user something else              | `useHumanInTheLoop`                                                                   | `references/approvals.md`    |
| Tell the agent about the app             | `useAgentContext`                                                                     | `references/hooks-and-tools.md`    |
| Change colors and type                   | `theme` on `Ajora`                                                                    | `references/theming-and-customization.md` |
| Change texts, or translate               | `chat={{ labels }}`                                                                   | `references/localization-and-accessibility.md` |
| Replace a part of the chat               | Its slot in `chat`                                                                    | `references/chat-ui.md`            |
| Popup or bottom sheet                    | `AjoraPopup` or `AjoraSidebar` inside `AjoraProvider`                                  | `references/chat-ui.md`            |
| Design the whole screen                  | `useChat`                                                                             | `references/own-ui.md`             |
| Photos and files                         | `provider={{ uploadAttachment, attachmentLimits }}`, and an `images` policy on the server | `references/attachments.md`     |
| Voice input                              | `VoiceInput` from `@ajora/react-native/voice`                                          | `references/voice.md`              |
| Keep drafts when the app is closed       | `provider={{ storage: AsyncStorage }}`                                                | `references/offline-and-resume.md` |
| List, rename or delete chats             | `useThreads`, the server's `/threads` routes, and `threadId` on `Ajora`                | `references/threads.md`            |
| Report or reword errors                  | `provider={{ onError }}`, `chat={{ describeError }}`                                   | `references/error-handling.md`     |
| Make it faster                           | Stable renderers and slots, fewer subscriptions                                        | `references/performance.md`        |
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

- **`@ajora/server` takes JPEG, PNG and WebP only**, 2 per message and up to 4 MB. The
  app's defaults allow more, so set `attachmentLimits`.
- **There is no list of chats, no switching between versions of an answer and no
  offline history** in the library. Build the first with `useThreads`; say so if the user
  asks for the others.

## Mistakes to avoid

- `Ajora` inside another `AjoraProvider`. `Ajora` has its own; use `AjoraChat` there.
- A `SafeAreaView` around `Ajora`. It leaves out the system bars by itself.
- Arrays of renderers, or components for slots, made inside a component. Put them
  outside of it, or they lose their state with each redraw.
- `"react-native-worklets/plugin"` in the Babel config of an Expo app. Expo adds it.
- A tool renderer without `WildcardToolCallRender` beside it: the other tools disappear.
- `EXPO_PUBLIC_AJORA_URL` read through a variable name, such as `process.env[name]`. Expo
  replaces only the exact text. Restart the bundler after a change.
- `localhost` as the address of the server on a phone or the Android emulator.
- `AjoraChat` and `useChat` for the same agent at the same time.
- A `value` for the composer only to keep a draft. Use `storage`.

## Tell the user

What you changed, how to open the chat, whether the app has to be built again, and
what you could not check, such as how it looks on a phone.
