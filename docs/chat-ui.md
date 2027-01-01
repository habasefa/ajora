# Chat UI

| Component      | What it is                                                                           |
| -------------- | ------------------------------------------------------------------------------------ |
| `Ajora`        | A whole chat with everything around it. Its `chat` prop takes all props on this page |
| `AjoraChat`    | The chat alone, inside an `AjoraProvider`                                            |
| `AjoraPopup`   | A button that opens the chat in a modal                                              |
| `AjoraSidebar` | A closed text box at the bottom that opens the chat in a sheet                       |

They all show the same chat, with the same history, suggestions and tools. The examples here use
`AjoraChat`; with `Ajora`, write `<Ajora chat={{ labels }} />` instead of `<AjoraChat labels={labels} />`.

## Full screen

```tsx
<AjoraChat
  safeAreaEdges={["top", "bottom"]}
  labels={{
    chatInputPlaceholder: "Ask about your trip",
    chatDisclaimerText: "AI can make mistakes. Check important information.",
  }}
/>
```

The chat fills its parent, which needs a height, such as `flex: 1`.

`safeAreaEdges` names the edges of the screen that the chat reaches. It then also fills the space behind the
system bars, and messages fade out below them. Do not put it into a `SafeAreaView` as well, or the space is
added twice. Below a header of your own, use `["bottom"]`. `Ajora` uses both edges by itself.

`AjoraChat` leaves the icons of the status bar to you: set `StatusBar` to match `colors.background`.

## Popup

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/popup-light.webp" alt="A city guide with a round chat button in the lower corner" width="260" />

```tsx
import { AjoraPopup, AjoraProvider } from "@ajora/react-native";
import type { ReactNode } from "react";
import { View } from "react-native";

export function WithSupport({ children }: { children: ReactNode }) {
  return (
    <AjoraProvider runtimeUrl={process.env.EXPO_PUBLIC_AJORA_URL}>
      <View style={{ flex: 1 }}>
        {children}
        <AjoraPopup agentId="support" defaultOpen={false} />
      </View>
    </AjoraProvider>
  );
}
```

It starts open unless you set `defaultOpen={false}`. Put it next to the content that it covers, in a parent that
fills the screen. `header` replaces the header of the modal, and `labels.modalHeaderTitle` its title.

## Sheet

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/sidebar-light.webp" alt="The same city guide with a closed text box at the bottom that says: Ask about this guide" width="260" />
<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/sheet-light.webp" alt="The chat open in a sheet above the guide" width="260" />

```tsx
<View style={{ flex: 1 }}>
  {children}
  <AjoraSidebar collapsedPlaceholder="Ask about this guide" />
</View>
```

It starts closed; `defaultOpen` opens it. Like the popup, it has to be next to your content and not inside a small
view. `collapsed` replaces the closed text box with a component of yours, which gets `onPress`.

There is a [known limit](localization-and-accessibility.md#known-limits) for screen readers on iPhone.

## Suggestions

Fixed suggestions for a new chat:

```tsx
import { AjoraChat, type Suggestion } from "@ajora/react-native";

const starters: Suggestion[] = [
  {
    id: "billing",
    title: "Billing",
    message: "Help me understand my latest bill",
    icon: "receipt-outline",
  },
  {
    id: "account",
    title: "Account",
    message: "How do I update my profile?",
    icon: "person-outline",
  },
];

<AjoraChat starterSuggestions={starters} />;
```

Ionicons is built in. To use another icon family, install its package and give it
to the provider under the name that you use as `iconFamily`:

```tsx
import { AjoraProvider } from "@ajora/react-native";
import MaterialIcons from "@react-native-vector-icons/material-icons";

<AjoraProvider runtimeUrl={runtimeUrl} iconFamilies={{ MaterialIcons }}>
  {children}
</AjoraProvider>;
```

The agent can also suggest what to ask next. This is a hook, for a component inside the provider or
inside `Ajora`:

```tsx
function SupportSuggestions() {
  useConfigureSuggestions({
    instructions:
      "Suggest short next questions for a customer-support conversation.",
    minSuggestions: 1,
    maxSuggestions: 3,
    available: "after-first-message",
  });

  return null;
}
```

Pass `suggestions` instead of `instructions` for a fixed list. `available` says when they are
shown, and you can change it at any time:

| `available`              | New chat | After an answer |
| ------------------------ | -------- | --------------- |
| `"always"`               | yes      | yes             |
| `"before-first-message"` | yes      | no              |
| `"after-first-message"`  | no       | yes             |
| `"disabled"`             | no       | no              |

Each dynamic request is a model run, so you may want to let users turn
suggestions after an answer off:

```tsx
function NextQuestions({ isOn }: { isOn: boolean }) {
  useConfigureSuggestions({
    instructions: "Suggest short next questions.",
    available: isOn ? "always" : "before-first-message",
  });
  return null;
}
```

Turning them off also removes the ones on screen and stops a request that is
still running. Scope a config with
`consumerAgentId` when multiple agents are on the same screen. A dynamic config
asks for short button labels as titles; set `titleDescription` to ask for
something else.

If your app has its own suggestions, for example saved with the conversation,
pass them as `suggestions`. An empty array shows none.

## Composer

`inputProps` changes the text box and what is around it:

```tsx
<AjoraChat
  inputProps={{
    placeholder: "Describe the issue",
    maxLines: 5,
    compactWhenIdle: true,
    disclaimerPlacement: "list",
  }}
/>
```

- `models`, `selectedModelId` and `onModelSelect` add a [model picker](core-concepts.md#models).
  `agents`, `selectedAgentId`, `onAgentSelect` and `showAgentSelector` do the same for agents.
- `compactWhenIdle` shrinks the composer to one row while it is empty and not
  focused.
- `disclaimerPlacement="list"` shows the disclaimer once, below the latest
  finished answer. `"above"` keeps it just above the composer.
- `attachmentOptions` changes the choices in the attachment sheet.
  `attachmentPicker` replaces the sheet. See [Attachments](attachments.md#change-the-sheet).
- `icons` replaces single icons: `send`, `stop`, `attachment`, `model`,
  `settings`, and `microphone`.
- `settingsButton` replaces the settings button and its agent picker.
- `MentionSuggestionsComponent` replaces the list of mention suggestions.
  Pass `mentionSuggestions` with `id` and `name`. Selecting an item keeps the ID
  and displays the name, for example `@Ada`. Backspace removes the full reference.
  Use `mentionTextStyle` for the label and `mentionPrefix` for a display-only
  prefix, such as a glyph with an icon font. If you override `getMentionValue`,
  return just the ID. For a custom `userTextRenderer`, call `parseMentions(content)`
  and render each part's `text` or use its `mention.id` and `mention.name` for a link.
- `voiceInput` adds a [microphone](voice.md).
- `isRunning` shows the stop button for a run that your app started itself.

A message can be sent [while an answer arrives](offline-and-resume.md#sending-while-an-answer-arrives).
A long press on a message of the user offers to edit it, which replaces it and all that came
after it. `@ajora/server` stores the new text from 1.0.1 on.

An app that controls `value` itself gets neither: the text is then its own. To
keep what the user wrote, use
[`storage`](offline-and-resume.md#keep-drafts-when-the-app-is-closed) instead of `value`.

For a fully custom composer, pass the `input` slot. A slot component receives
the normal `AjoraChatInputProps`, including Ajora's send and stop handlers:

```tsx
import {
  AjoraChat,
  AjoraChatInput,
  type AjoraChatInputProps,
} from "@ajora/react-native";

function BrandedComposer(props: AjoraChatInputProps) {
  return (
    <AjoraChatInput
      {...props}
      placeholder="How can the team help?"
      style={{ marginHorizontal: 12 }}
    />
  );
}

export function Screen() {
  return <AjoraChat input={BrandedComposer} />;
}
```

## Slots

Each part of the chat is a slot that takes a component of yours, or props for the one that is there:

```tsx
import { AjoraChat, useAjoraColors } from "@ajora/react-native";
import { Text, View } from "react-native";

function Welcome() {
  const colors = useAjoraColors();
  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
      <Text style={{ color: colors.text, fontSize: 24 }}>Good morning</Text>
    </View>
  );
}

export function Screen() {
  return (
    <AjoraChat
      // A component of yours
      emptyState={Welcome}
      // Props for the built-in one
      thinkingIndicator={{ text: "One moment" }}
    />
  );
}
```

| Slot                   | What it is                                |
| ---------------------- | ----------------------------------------- |
| `emptyState`           | A new chat                                |
| `loadingState`         | While a chat loads                        |
| `scrollView`           | The list of messages                      |
| `messageView`          | The messages. Takes props only, see below |
| `thinkingIndicator`    | Until the first word of an answer         |
| `suggestionView`       | Suggestions after an answer               |
| `scrollToBottomButton` | The button that leads back to the end     |
| `errorMessage`         | See [Error handling](error-handling.md)   |
| `input`                | The composer                              |

`messageView` has slots of its own: `assistantMessage`, `userMessage`, `thinkingIndicator` and
`errorMessage`. Thumbs up and down appear once you handle them:

```tsx
<AjoraChat
  messageView={{
    assistantMessage: {
      onThumbsUp: (message) => console.log("good", message.id),
      onThumbsDown: (message) => console.log("bad", message.id),
    },
  }}
/>
```

Put your components outside of the screen's component. One that is made inside is a new one on each render
and loses its state.

If you replace a control, keep its role, label and disabled state. To replace the whole view, use `chatView`, or
[draw the chat yourself](own-ui.md).

## Message text

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/math-light.webp" alt="An answer with a formula, a block of code and a table" width="260" />

Answers are Markdown: headings, lists, tables, code, quotes, links and formulas in LaTeX, drawn natively by
`react-native-enriched-markdown`. `npx ajora init` installs it. Without it, answers are plain text.

Your own renderer can take over for one side or both:

```tsx
<AjoraChat
  userTextRenderer={({ content }) => <Text>{content}</Text>}
  assistantTextRenderer={({ content, streaming }) => (
    <Text>
      {content}
      {streaming ? " …" : ""}
    </Text>
  )}
/>
```

Links open only if they use `http`, `https`, `mailto` or `tel`, because the model writes them. For links into
your app, handle every link yourself:

```tsx
<AjoraChat
  messageView={{
    assistantMessage: { onLinkPress: (url) => console.log("open", url) },
  }}
/>
```

A renderer runs for each step of an answer, so keep it cheap.

## Style overrides

The [theme](theming-and-customization.md) changes the whole chat, and
[a `style` on a slot](theming-and-customization.md#one-part-only) one part of it.

## Scrolling

The list follows new and growing content. A drag away from the end stops it, and
dragging back, the scroll-to-bottom button, or a new message starts it again.
Set `autoScroll={false}` to turn following off.

Each new question moves to the top, with room below it for the answer, and so
does a question that is answered again. It stays there after a short answer,
until the next one. To keep the end of the list in view instead:

```tsx
<AjoraChat scrollView={{ anchorLatestUserMessage: false }} />
```

The same slot accepts `onScroll`, `onScrollBeginDrag`, and `onScrollEndDrag`,
for example to hide a header.

## Steps, approvals and sources

What an agent does between two texts is a list of steps, one line for each tool. A line opens to the
arguments and the result. Give tools a name for people with `labels.toolNames`:

```tsx
<AjoraChat labels={{ toolNames: { search_web: "Searching the web" } }} />
```

Questions of the agent appear below the last message, and
[sources](hooks-and-tools.md#sources) below the answer. `sourcesView` of
`assistantMessage` replaces the list of sources.

## Labels

`labels` has every text and accessibility label of the chat:

```tsx
<AjoraChat
  labels={{
    chatEmptyStateTitle: "How can I help?",
    chatInputPlaceholder: "Ask about your trip",
    assistantMessageToolbarRegenerateLabel: "Another answer",
  }}
/>
```

[Localization and accessibility](localization-and-accessibility.md) covers translation and screen readers.

## Errors

The chat says in plain words what went wrong, and offers "Try again" where that can help. A message that never
reached the server goes back to the text box. [Error handling](error-handling.md) shows how to report errors and
change the texts.
