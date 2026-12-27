# Localization and accessibility

## Translate the chat

Every text and every accessibility label of the chat is in `labels`. English is built in;
there are no other translations. Pass your own, and leave out what you do not want to change:

```tsx
import { Ajora, type AjoraChatLabels } from "@ajora/react-native";

const german: Partial<AjoraChatLabels> = {
  chatInputPlaceholder: "Nachricht schreiben …",
  chatEmptyStateTitle: "Wie kann ich helfen?",
  chatDisclaimerText: "KI kann Fehler machen. Prüfe wichtige Angaben.",
  sendButtonLabel: "Nachricht senden",
  stopButtonLabel: "Antwort stoppen",
  approvalTitle: "„{tool}“ erlauben?",
  errorNetwork: "Der Server ist nicht erreichbar. Prüfe deine Verbindung.",
  errorRetry: "Erneut versuchen",
  toolNames: { search_web: "Suche im Web" },
};

export default function AssistantScreen() {
  return (
    <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} chat={{ labels: german }} />
  );
}
```

To translate everything, type the object as `AjoraChatLabels` instead of a `Partial`.
TypeScript then names each text that is missing, also after an update.

- `AjoraChatDefaultLabels` has the English texts, to copy from.
- Words in braces, such as `{tool}`, `{count}` and `{time}`, are filled in. Keep them.
- `toolNames` gives the agent's tools names for people. Without it, `search_web` is shown as
  "Search web".
- The language of the answers is up to your agent. Tell it the user's language with
  `useAgentContext`.

What `labels` does not reach: an image without a file name is read out as "Attached image",
and the `collapsedPlaceholder` of `AjoraSidebar` is a prop of its own.

## Right to left

The chat follows React Native's layout direction, so it is mirrored in Arabic, Hebrew and other
languages that are written from right to left. Arrows are mirrored too. Icons that you pass
yourself are not. Expo's guide to
[localization](https://docs.expo.dev/guides/localization/) shows how to turn right-to-left
layout on.

## Accessibility

What the chat does by itself:

- Every control has a role, a label, and its state, such as disabled or expanded.
- New errors, questions of the agent, "Reconnecting…" and the start of an answer are announced
  to screen readers.
- Text grows with the size that the user has set for the phone.
- With reduced motion, the loading dots, the shimmer and the moving buttons keep still.
- Errors and approvals never rely on color alone.

What is left to you:

- **Contrast.** Themes are not checked. Only text on `primary` is chosen for you, black or white,
  and only if you do not set `onPrimary`. Check your own colors, in light and dark.
- **Your own parts.** A component in a slot, a card or a tool renderer needs its own role, label and
  state. See [the approval buttons](approvals.md#another-question) for an example.

### Known limits

- The chat has not been tested by hand with VoiceOver or TalkBack on a real device. The above comes
  from the code and its tests.
- On iPhone, after the sheet of `AjoraSidebar` has been closed once, screen readers do not find the
  collapsed bar, although it is visible. Until that is fixed, give users another way to the chat, such
  as a full-screen route with `Ajora`.

If you use a screen reader and something is in your way,
[please tell us](https://github.com/habasefa/ajora/issues/new?template=bug.yml).
