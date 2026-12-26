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

```bash
npm uninstall react-native-ajora
npx expo install @ajora/react-native
npx ajora init
```

Change the imports to `@ajora/react-native`, then read
[what else is different](../packages/react-native/CHANGELOG.md#020---2026-12-25).
