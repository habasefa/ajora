# Troubleshooting

## Start with the doctor

In the folder of your app:

```bash
npx ajora doctor
```

It checks what goes wrong most often, and says how to fix it:

| Check        | What it looks for                                                                  |
| ------------ | ---------------------------------------------------------------------------------- |
| `packages`   | Missing packages, and versions that do not fit Ajora or your Expo SDK              |
| `duplicates` | React or a native package that is installed twice                                  |
| `babel`      | The Reanimated plugin: missing, or added a second time                             |
| `config`     | The icon font and dark mode in `app.json`                                          |
| `setup`      | A screen that shows the chat, with what it needs around it                         |
| `secrets`    | Keys in `EXPO_PUBLIC_` variables, which anyone can read in the app                 |
| `server`     | A server that does not answer, refuses the token, or has no agent called `default` |
| `answer`     | With `--chat`: a real answer, and whether it arrives word by word                  |

It takes the server's address from `EXPO_PUBLIC_AJORA_URL`, or from `--url`. If the server wants a sign-in, put a user's
token in `AJORA_TOKEN`:

```bash
AJORA_TOKEN="…" npx ajora doctor --chat
```

The command fails when a check fails, so it can run in CI. `--json` prints
`{ ok, version, checks: [{ id, status, message, fix }] }`, where `status` is `ok`, `warning` or `failed`.

## The app will not bundle

### `Cannot find module` for a peer dependency

Install both the package and its peers:

```bash
npx expo install --check
npx expo-doctor
```

For npm projects, clear a partially installed tree:

```bash
npm ci
npx expo start --clear
```

Do not suppress peer-dependency failures with `--legacy-peer-deps` until you
have identified the conflicting package.

### Reanimated worklet error

Expo adds the Babel plugin by itself; remove it from your own Babel config if it
is listed there. In a bare project, confirm that the plugin required by the
installed Reanimated version is last in the plugin list. Then restart with a
cleared cache:

```bash
npx expo start --clear
```

For a development build, rebuild after changing Babel or native dependencies.
If your Reanimated version requires `react-native-worklets/plugin`, use that
plugin instead of the older `react-native-reanimated/plugin`.

### Invalid hook call

Run `npm ls react`. If it lists more than one version, a package brought its own
copy of React. Install the React version that your React Native version needs,
and update the package that asks for another one.

### BottomSheetModalInternalContext cannot be null

A sheet was rendered without a `BottomSheetModalProvider`. The chat components
bring one, but `AjoraChatInput` and the sheets used on their own need your app
to wrap them in the provider from `@gorhom/bottom-sheet`.

### Vector icons show missing glyphs

1. Confirm `@react-native-vector-icons/ionicons` is installed, and the package of
   every other family that you use.
2. Add their config plugins to Expo configuration.
3. Run `npx expo prebuild`.
4. Rebuild the native app.

Metro restart alone does not apply config-plugin changes.

A star shape in place of a suggestion's icon means that its `iconFamily` is not
in `iconFamilies` on `AjoraProvider`.

## The app closes right at the start on iOS 27

Seen with Expo SDK 54 and Xcode 27: iOS refuses apps that were built with its SDK and do not use the scene lifecycle, which
the native project of SDK 54 does not. It comes from that project, not from Ajora. Move to a newer Expo SDK, or build with Xcode 26.

## The chat is not where it should be

- **Nothing to see:** the chat fills its parent, which needs a height. Give it `flex: 1`, up to the root.
- **A gap at the top or bottom:** `Ajora` leaves out the system bars by itself. Take the `SafeAreaView` away, or name only
  the edges it reaches with `chat={{ safeAreaEdges: ["bottom"] }}`.
- **`AjoraPopup` or `AjoraSidebar` is cut off:** put it next to the content that it covers, in a parent that fills the
  screen.

## "Ajora needs the `url` of your server"

`url` was empty. If it comes from `process.env.EXPO_PUBLIC_AJORA_URL`, the variable has to be in `.env.local`, with this
prefix, and written out in the code: Expo replaces the text `process.env.EXPO_PUBLIC_AJORA_URL` when it builds the app.
Restart `npx expo start` after a change.

## "Can't reach the server"

`localhost` is the phone, not your computer:

| Where the app runs | Address of your computer                 |
| ------------------ | ---------------------------------------- |
| iOS Simulator      | `localhost`                              |
| Android emulator   | `10.0.2.2`                               |
| Phone              | Its address in your network, or a tunnel |

- `npx ajora doctor` tries the address from your computer. If that works and the phone does not reach it, look at the
  network: the same Wi-Fi, no firewall.
- In a release build, Android and iOS refuse plain `http://`. Use HTTPS.

## The agent is missing, or every request returns 404

- The address needs the base path, such as `/api/ajora`.
- `agentId` must be one that the server has. Upper and lower case matter. `npx ajora doctor` lists them.
- Another server than `@ajora/server` may have one address for everything. Set `useSingleEndpoint` on the provider then.

## Requests fail with 401 or 403

- **401:** `authenticate` returned nobody. Is `getToken` called, and does it return an access token and not a refresh token?
  `jwtAuth` accepts `HS256` unless you set `algorithms`.
- **403:** the chat belongs to another user. If several people sign in on one phone, give `Ajora` `key={user.id}`, so that the
  next one starts with an empty chat.

## The answer arrives all at once

A proxy between the server and the app holds it back. `npx ajora doctor --chat` says so.
[Behind a proxy](server.md#behind-a-proxy) has the settings.

## An answer fails

The chat shows a general text. The cause is in the log of a development build, and in
[`onError`](error-handling.md#report-errors): look at `error.kind`, `error.code` and `error.message`. If they say that the
server failed, the reason is in the server's log and is not sent to the app.

## Earlier messages are gone

- Without a `runner`, the server keeps chats in memory, and a restart deletes them. Add [Postgres](postgres.md).
- The chat needs the same `threadId` as before. Without one, a new chat starts.
- With `useChat`, add [`useHistory`](threads.md#load-history-yourself).

## Suggestions do not appear

- Those that the agent makes are a model run. If it fails, `onError` reports it.
- `available` says [when they are shown](chat-ui.md#suggestions).
- `consumerAgentId` has to be the agent of the chat.

## A tool is not called, or does nothing

- The component with `useFrontendTool` has to be on the screen, inside `Ajora` or the provider.
- `agentId` of the tool, if it has one, has to be the agent of the chat.
- If the arguments do not fit `parameters`, the handler is not called, and the agent gets the error. Look at the result of the
  call in the list of steps.
- Zod 4 schemas need Zod 4.2 or newer.

## A question of the agent does not go away

`useHumanInTheLoop` waits until its component calls `respond`. It has `respond` only while `status` is `executing`.

With Mastra, a tool with `requireApproval` needs an agent that is registered with a `Mastra` instance with storage. Without it
the answer fails.

## There is no button for attachments

It appears once the provider has [`uploadAttachment`](attachments.md). If a photo is refused only after sending, the server has
no `images` policy, or the file is over the [limits](attachments.md#limits).

## The keyboard covers the composer, or there is a gap

The chat moves above the keyboard by itself. Do not wrap it in a `KeyboardAvoidingView`, which would move it twice, and do not
give it a fixed height. After installing `react-native-keyboard-controller`, build the app again.

## Still blocked?

Open a [GitHub issue](https://github.com/habasefa/ajora/issues/new?template=bug.yml)
with:

- Ajora, Expo, React Native, and React versions;
- platform and device/simulator;
- the smallest behavior that reproduces the issue;
- relevant Metro or native logs with secrets removed;
- whether the runtime works from a non-Ajora client.

For security issues, follow [SECURITY.md](../SECURITY.md) instead of opening a
public issue.
