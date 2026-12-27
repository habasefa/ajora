# Upgrading

The three packages have the same version. Upgrade the server first: it works with
older apps, which stay on phones for a long time.

```bash
npx expo install @ajora/react-native@latest
npx ajora init     # installs what a new version needs; changes nothing of yours
npx ajora doctor
npx tsc --noEmit
```

Build the app again if `init` installed something. The changelogs have every
detail: [app](../packages/react-native/CHANGELOG.md),
[server](../packages/server/CHANGELOG.md),
[Postgres](../packages/postgres/CHANGELOG.md).

## From 0.3 to 1.0

Nothing in the API was removed. `AjoraProvider` and `AjoraChat` stay as they are;
`Ajora` is a shorter way to write the same. What users see changes:

- A new question goes to the top of the screen and its answer below it. For the
  end of the list as before, set `scrollView={{ anchorLatestUserMessage: false }}`.
- Users can write the next message during an answer, and edit an earlier one with a
  long press. Editing needs the server at 1.0.1, else the old text comes back when
  the chat is opened again. An app that controls the composer's `value` keeps the
  earlier behavior for both.
- Questions of an agent on the server have a card. If your app showed one of its
  own for `agent.pendingInterrupts`, return it from `renderInterrupt`, or remove it.
- An answer lists its sources, if your agent sends them.

## From 0.2 to 0.3

- If your app has `@ag-ui/client` or `@ag-ui/core` itself, it needs `^1.0.8`. For
  types alone, import them from `@ajora/react-native` instead.
- What an agent thinks is a message with the role `reasoning` in `agent.messages`.
  Skip roles that you do not know when you show messages yourself.
- Files are `image`, `audio`, `video` or `document` parts, no longer `binary`.

## From `react-native-ajora`

`react-native-ajora` moved to `@ajora/react-native` and gets no more versions.

1. Replace the package, and let `init` install what the new one needs:

   ```bash
   npm uninstall react-native-ajora
   npx expo install @ajora/react-native
   npx ajora init
   ```

2. Change the imports from `react-native-ajora` to `@ajora/react-native`. `tsc` then names what was removed.
3. Go through the list below. All of it is from 0.1 to 0.2; then read the sections above.

4. Remove packages that Ajora no longer needs, unless you use them yourself: `moti`, `expo-linear-gradient`,
   `react-native-svg`, `@expo/react-native-action-sheet`, `expo-linking` and the icon packages other than Ionicons.
5. Build the app again.

| Before                                         | Now                                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `AjoraChatError`, `FetchHistoryError`          | [`AjoraError`](error-handling.md), with a `kind`                                                |
| The `errorMessage` slot gets `message`         | It gets `error`                                                                                 |
| The server's message was shown to users        | A general text is shown. Send your own as `userMessage`                                         |
| 14 icon families were built in                 | Only Ionicons. Pass others as `iconFamilies` to the provider                                    |
| `onSettingsPress` was called in addition       | It replaces the agent picker                                                                    |
| Black and white, answers in a bubble           | Warm colors, no bubble. `themePresets.neutral` keeps the old colors                             |
| `userBubbleStyle`, `containerStyle` and others | A [`style` on the slot](theming-and-customization.md#one-part-only). The old ones had no effect |
| Threads came from a path of one app            | From `/threads` below `runtimeUrl`                                                              |

The changelog has [every detail](../packages/react-native/CHANGELOG.md#020---2026-12-25).
