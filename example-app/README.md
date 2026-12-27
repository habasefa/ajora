# Example App

One chat in three looks, made with `@ajora/react-native`:

| Look                              | What it shows                                                         |
| --------------------------------- | --------------------------------------------------------------------- |
| [Default](looks/DefaultLook.tsx)  | `Ajora` as it comes, with drafts that are kept and voice input        |
| [Brand](looks/BrandLook.tsx)      | The same component with a theme, texts, suggestions and a weather card |
| [Own](looks/OwnLook.tsx)          | A terminal, drawn from scratch with `useChat`                         |

The app stays on Expo SDK 54, the oldest that Ajora supports.

## Prerequisites

- Node.js 22+
- Xcode or Android Studio. The app has native modules that Expo Go does not
  include, so it runs as a development build.
- A server with an agent named `default`. Run `npm install && npm run demo` in the
  repository's root folder for the [demo agent](../example-server/demo-agent.ts),
  which needs no model or key. Ask it for the weather, to delete a file, or to
  research a trip.

## Setup

1. Install dependencies:

```bash
cd example-app
npm install
```

2. (Optional) Configure the runtime URL in `.env`. The default is
   `http://localhost:3000/api/ajora`:

```
EXPO_PUBLIC_AJORA_URL=http://192.168.1.20:3000/api/ajora
```

On a physical device, use your machine's LAN IP. The Android emulator reaches
your machine at `10.0.2.2`.

3. Build and run the app:

```bash
# iOS
npm run ios

# Android
npm run android
```

## Working on the library

`npm install` copies the library from `packages/react-native`, as it would be
published (see `.npmrc`). After changing the library, copy it again and restart
Metro with an empty cache:

```bash
npm run update-library
npx expo start --clear
```

## Speed test

It opens a chat of 500 messages, has the demo agent write three answers into it,
and shows whether each target was met. Use a release build or `--no-dev`:
development code is several times slower.

```bash
# In the root folder: 100 pieces of text per second
DEMO_PACE=10 npm run demo

# In this folder
EXPO_PUBLIC_SPEED_TEST=1 npx expo start --no-dev --minify --clear
```

| Measure                                 | Target        |
| --------------------------------------- | ------------- |
| Opening the chat, to the first messages | 300 ms        |
| Frames dropped while an answer arrives  | 5 %           |
| Longest time that JavaScript is blocked | 100 ms        |
| Redraws of messages that did not change | 10 per answer |

The results are on the screen and in the log of the device, after `SPEED`.
Repeat a run that missed a target: an emulator sometimes stops drawing for a
moment by itself. What counts in the end is a real, low-cost phone.

## Pictures for the guides

`EXPO_PUBLIC_SCREENSHOTS=1` shows one screen without the tabs. Launch arguments say which one, and what
to send, so that a picture can be taken again without touching the simulator. Build a release with the
address of the demo server, install it, and:

```bash
xcrun simctl status_bar booted override --time 9:41 --batteryLevel 100
xcrun simctl launch booted com.hab-asefa.exampleapp \
  -scene chat -message "Plan a weekend in Lisbon"
xcrun simctl io booted screenshot chat.png
```

The scenes are `chat`, `demo`, `brand`, `own`, `sidebar`, `sheet` and `popup`; see
[Screenshots.tsx](Screenshots.tsx). iOS only.
