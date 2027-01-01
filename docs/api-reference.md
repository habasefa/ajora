# API reference

Everything here is exported from `@ajora/react-native`, except `VoiceInput`, which is in
[`@ajora/react-native/voice`](voice.md). Do not import from paths inside the package.

The props and signatures on this page are checked against the package's types on every change.
For the server, see [Server](server.md#options) and [Postgres](postgres.md#options).

## Components

### `Ajora`

A complete chat with everything it needs around it. Give it `url` or `demo`.

<!-- props of AjoraProps -->

| Prop          | Type                            | Default     | Description                                                                                 |
| ------------- | ------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `url`         | `string`                        | —           | The address of your server                                                                  |
| `demo`        | `boolean`                       | `false`     | Answers from a script on the phone                                                          |
| `getToken`    | `GetToken`                      | —           | The user's token, or a promise of it. Asked for again in the foreground and after a refusal |
| `agentId`     | `string`                        | `"default"` | The agent on the server                                                                     |
| `threadId`    | `string`                        | a new chat  | The conversation to open                                                                    |
| `theme`       | `AjoraThemeCustomization`       | —           | Colors, type and spacing                                                                    |
| `colorScheme` | `"light" \| "dark" \| "system"` | `"system"`  |                                                                                             |
| `provider`    | props of `AjoraProvider`        | —           | Everything else that it accepts                                                             |
| `chat`        | props of `AjoraChat`            | —           | Everything else that it accepts                                                             |
| `children`    | `ReactNode`                     | —           | Components that call Ajora's hooks                                                          |

### `AjoraProvider`

The connection to the server, and what all chats below it share.

<!-- props of AjoraProviderProps -->

| Prop                      | Type                                  | Default          | Description                                                                                     |
| ------------------------- | ------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------- |
| `children`                | `ReactNode`                           | required         | Descendants that use Ajora                                                                      |
| `runtimeUrl`              | `string`                              | —                | Address of the server. Required, except with a local agent                                      |
| `headers`                 | `Record<string, string>`              | `{}`             | Headers sent with runtime requests                                                              |
| `properties`              | `Record<string, unknown>`             | `{}`             | Application properties forwarded to the runtime                                                 |
| `useSingleEndpoint`       | `boolean`                             | `false`          | Selects single AG-UI endpoint transport                                                         |
| `agents__unsafe_dev_only` | `Record<string, AbstractAgent>`       | `{}`             | Local development agents; not a production server                                               |
| `renderToolCalls`         | `ReactToolCallRenderer<any>[]`        | —                | Stable tool renderer registry                                                                   |
| `renderActivityMessages`  | `ReactActivityMessageRenderer<any>[]` | —                | Stable activity renderer registry                                                               |
| `renderCustomMessages`    | `ReactCustomMessageRenderer[]`        | —                | Stable custom-message renderer registry                                                         |
| `frontendTools`           | `ReactFrontendTool[]`                 | —                | Stable static frontend tool registry                                                            |
| `humanInTheLoop`          | `ReactHumanInTheLoop[]`               | —                | Stable static interactive-tool registry                                                         |
| `uploadAttachment`        | `UploadAttachmentFn`                  | —                | Enables attachments and uploads local files                                                     |
| `attachmentLimits`        | `AttachmentLimits`                    | package defaults | Validates count, size, and MIME types                                                           |
| `maxFollowUpRuns`         | `number`                              | `25`             | Automatic runs in a row with frontend tool results                                              |
| `preferences`             | `Partial<AjoraRuntimePreferences>`    | package defaults | Client preferences such as haptics                                                              |
| `iconFamilies`            | `AjoraIconFamilies`                   | Ionicons         | Icon components that suggestions use by name                                                    |
| `storage`                 | `AjoraStorage`                        | —                | Keeps [drafts](offline-and-resume.md#keep-drafts-when-the-app-is-closed) when the app is closed |
| `storageKey`              | `string`                              | `"ajora"`        | Key in `storage`; include the user's ID                                                         |
| `onError`                 | `(event: AjoraErrorEvent) => void`    | —                | Called once for each [failure](error-handling.md)                                               |

By default, 10 files of 25 MB each are allowed: JPEG, PNG, WebP, HEIC, PDF and plain text. `@ajora/server`
[allows less](attachments.md#limits).

`useAjora()` gives components below it the client itself, for what no hook covers:

```tsx
function ConnectionStatus() {
  const { ajora, runtimeConnectionStatus } = useAjora();
  return (
    <Text>
      {runtimeConnectionStatus} {ajora.runtimeUrl}
    </Text>
  );
}
```

### `AjoraChat`

One conversation: messages, composer, suggestions, history, drafts and errors. Needs an `AjoraProvider` above it.

<!-- props of AjoraChatProps -->

| Prop                    | Type                                         | Default          | Description                                           |
| ----------------------- | -------------------------------------------- | ---------------- | ----------------------------------------------------- |
| `agentId`               | `string`                                     | `"default"`      | Runtime agent to use                                  |
| `modelId`               | `string`                                     | runtime fallback | Model ID for runs                                     |
| `threadId`              | `string`                                     | generated UUID   | Persisted conversation ID                             |
| `isNewThread`           | `boolean`                                    | no `threadId`    | Open on the empty state, not loading                  |
| `labels`                | `Partial<AjoraChatLabels>`                   | English defaults | UI and accessibility copy                             |
| `starterSuggestions`    | `Suggestion[]`                               | —                | Suggestions for the empty state                       |
| `suggestions`           | `Suggestion[]`                               | configured ones  | Suggestions after an answer                           |
| `textSelectable`        | `boolean`                                    | renderer default | Whether message text can be selected                  |
| `isLoading`             | `boolean`                                    | `false`          | App-owned loading state                               |
| `isModalDefaultOpen`    | `boolean`                                    | `true`           | Initial open state for shell configs                  |
| `inputProps`            | `Partial<AjoraChatInputProps>`               | —                | Composer configuration                                |
| `style`                 | `StyleProp<ViewStyle>`                       | —                | Root view style                                       |
| `safeAreaEdges`         | `("top" \| "right" \| "bottom" \| "left")[]` | none             | Screen edges the chat reaches                         |
| `onSendError`           | `(error: AjoraError) => void`                | —                | Called when a run fails                               |
| `describeError`         | `DescribeError`                              | labels           | Text and button for an error                          |
| `renderInterrupt`       | `RenderInterrupt`                            | a card           | [A question of the agent](approvals.md#your-own-card) |
| `textRenderer`          | `(props) => ReactNode`                       | —                | Renders both message roles                            |
| `userTextRenderer`      | `(props) => ReactNode`                       | —                | Renders only user text                                |
| `assistantTextRenderer` | `(props) => ReactNode`                       | —                | Renders only assistant text                           |
| `onRegenerate`          | `(message: AssistantMessage) => void`        | internal         | Overrides regeneration                                |
| `onMessageLongPress`    | `(message: Message) => void`                 | internal         | Overrides long-press behavior                         |
| `autoScroll`            | `boolean`                                    | internal default | Follow new and streaming content                      |
| `showThinkingIndicator` | `boolean`                                    | internal default | Show active-run thinking UI                           |
| `showEmptyState`        | `boolean`                                    | internal default | Show empty chat UI                                    |
| `showLoadingState`      | `boolean`                                    | internal default | Show loading UI                                       |

Text renderers have the type `AjoraTextRenderer`: `(props: { content: string; streaming?: boolean }) => ReactNode`.
`streaming` is true while the assistant is still writing the message.

#### Chat slots

Each takes a component, or props for the built-in one. [Chat UI](chat-ui.md#slots) has examples.

<!-- props of AjoraChatProps -->

| Slot                   | Replaces                          |
| ---------------------- | --------------------------------- |
| `input`                | Composer                          |
| `messageView`          | Message parts; partial props only |
| `scrollView`           | Message list scroller             |
| `suggestionView`       | Suggestion container              |
| `thinkingIndicator`    | Active thinking indicator         |
| `scrollToBottomButton` | Floating scroll-to-bottom control |
| `emptyState`           | Empty conversation UI             |
| `loadingState`         | Initial/history loading UI        |
| `errorMessage`         | Run-error UI                      |

`chatView` replaces the complete view.

### `AjoraPopup`

All props of `AjoraChat` except `chatView`, and:

<!-- props of AjoraPopupProps -->

| Additional prop | Type       | Description                               |
| --------------- | ---------- | ----------------------------------------- |
| `defaultOpen`   | `boolean`  | Whether it starts open; `true` by default |
| `header`        | slot props | Replaces the modal header                 |

The popup includes `AjoraChatToggleButton` and an animated modal.

### `AjoraSidebar`

All props of `AjoraChat` except `chatView`, and:

<!-- props of AjoraSidebarProps -->

| Additional prop        | Type       | Description                                         |
| ---------------------- | ---------- | --------------------------------------------------- |
| `defaultOpen`          | `boolean`  | Opens the bottom sheet on mount; defaults to closed |
| `header`               | slot props | Replaces the sheet header                           |
| `collapsedPlaceholder` | `string`   | Text for the closed composer bar                    |
| `collapsed`            | slot props | Replaces the closed composer affordance             |

### Building blocks

The package exports lower-level components for composition:

- `AjoraChatView`, `AjoraChatScrollView`,
  `AjoraChatScrollToBottomButton`
- `AjoraChatInput`
- `AjoraChatMessageView`, `AjoraChatUserMessage`,
  `AjoraChatAssistantMessage`
- `AjoraChatSuggestionView`, `AjoraChatSuggestionPill`,
  `AjoraChatSuggestionShimmer`
- `AjoraChatEmptyState`, `AjoraChatLoadingState`,
  `AjoraChatThinkingIndicator`, `AjoraChatThoughtsBubble`
- `MessageAttachments`
- `AjoraChatToolCallsView`, `WildcardToolCallRender`, `AjoraChatSources`
- `AjoraApprovalCard`, `AjoraChatInterrupts`
- `AjoraChatToggleButton`, `AjoraModalHeader`
- `AjoraPopupView`, `AjoraSidebarView`
- `AjoraMentionSuggestions`

The props of each are exported as `<name>Props`.

## Composer

### `AjoraChatInput`

Set these with `inputProps`:

<!-- props of AjoraChatInputProps -->

| Prop                          | Type                                      | Description                                             |
| ----------------------------- | ----------------------------------------- | ------------------------------------------------------- |
| `value`                       | `string`                                  | The text, if your app holds it itself                   |
| `onChange`                    | `(value: string) => void`                 | Text change callback                                    |
| `onSubmitMessage`             | `(value, attachments?, restore?) => void` | Submit a turn                                           |
| `onStop`                      | `() => void`                              | Stop the active run                                     |
| `isRunning`                   | `boolean`                                 | Show processing/stop behavior                           |
| `mode`                        | `"input" \| "processing"`                 | Composer mode                                           |
| `placeholder`                 | `string`                                  | Input placeholder                                       |
| `maxLines`                    | `number`                                  | Maximum expanded lines                                  |
| `autoFocus`                   | `boolean`                                 | Focus on mount                                          |
| `compactWhenIdle`             | `boolean`                                 | One row while empty and not focused                     |
| `disclaimerPlacement`         | `"input" \| "above" \| "list"`            | Under or above the composer, or after a finished answer |
| `voiceInput`                  | component                                 | The microphone: [voice input](voice.md)                 |
| `showAgentSelector`           | `boolean`                                 | Show agent picker affordance                            |
| `agents`                      | `AgentOption[]`                           | Agent picker options                                    |
| `selectedAgentId`             | `string`                                  | Selected agent                                          |
| `onAgentSelect`               | `(agent: AgentOption) => void`            | Agent selection                                         |
| `models`                      | `ModelOption[]`                           | Model picker options                                    |
| `selectedModelId`             | `string`                                  | Selected model                                          |
| `onModelSelect`               | `(model: ModelOption) => void`            | Model selection                                         |
| `mentionSuggestions`          | `MentionSuggestion[]`                     | Mention candidates                                      |
| `mentionTextStyle`            | `StyleProp<TextStyle>`                    | Text style for a selected reference                     |
| `mentionPrefix`               | `{ text: string, style?: StyleProp<TextStyle> }` | Visible prefix for the label in the input          |
| `onMentionSelect`             | `(suggestion) => void`                    | Mention selection                                       |
| `MentionSuggestionsComponent` | component                                 | Replaces the mention list                               |
| `showAddButton`               | `boolean`                                 | Show add affordance                                     |
| `onAddPress`                  | `() => void`                              | Add button callback                                     |
| `attachmentDraft`             | `AttachmentDraft`                         | Keeps the attachments outside of the composer           |
| `attachmentOptions`           | `AttachmentOption[]`                      | Choices in the attachment sheet                         |
| `attachmentPicker`            | component                                 | Replaces the attachment sheet                           |
| `onAttachmentRejected`        | `(rejections) => void`                    | Says why a file was refused, instead of the composer    |
| `icons`                       | `{ send?, stop?, attachment?, … }`        | Replaces single icons                                   |
| `showSettingsButton`          | `boolean`                                 | Show settings affordance                                |
| `onSettingsPress`             | `() => void`                              | Replaces opening the agent picker                       |
| `settingsButton`              | `ReactElement`                            | Replaces the settings button and agent picker           |
| `style`                       | `StyleProp<ViewStyle>`                    | Root style                                              |

Subcomponent slots include `textInput`, `sendButton`, `stopButton`,
`startTranscribeButton`, `audioRecorder`, and `children`. For a microphone, use
`voiceInput`. `audioRecorder` is an element of your own that takes the place of the
text input while `mode` is `"transcribe"`.

`onSubmitMessage` also receives `restore`, which puts the message back into the
composer and returns `true`, or returns `false` if the user has begun another one.

## Hooks

### `useAgent`

```ts
declare function useAgent(options?: {
  agentId?: string;
  updates?: UseAgentUpdate[];
}): { agent: AbstractAgent };
```

`UseAgentUpdate` values:

- `OnMessagesChanged`
- `OnStateChanged`
- `OnRunStatusChanged`

While an answer arrives, the component redraws at most 30 times per second.

### `useChat`

```ts
declare function useChat(options?: {
  agentId?: string;
  threadId?: string;
  modelId?: string;
}): {
  threadId: string;
  messages: Message[];
  isRunning: boolean;
  error: AjoraError | null;
  send: (content: UserMessage["content"]) => Promise<void>;
  stop: () => void;
  regenerate: (messageId?: string) => Promise<void>;
  retry: () => Promise<void>;
  interrupts: Interrupt[];
  answer: (interruptId: string, payload: unknown) => void;
  cancel: (interruptId: string) => void;
  isAnswered: (interruptId: string) => boolean;
};
```

For a [screen that you draw yourself](own-ui.md).

### `useInterrupts`

```ts
declare function useInterrupts(options?: { agentId?: string }): {
  interrupts: Interrupt[];
  answer: (interruptId: string, payload: unknown) => void;
  cancel: (interruptId: string) => void;
  isAnswered: (interruptId: string) => boolean;
};
```

What the agent asks before it goes on. It goes on once every interrupt has an
answer. An approval is answered with `{ approved: true }` or `{ approved: false }`.

### `useAgentMessages`

```ts
declare function useAgentMessages(options?: { agentId?: string }): Message[];
```

The messages for a chat screen of your own. Text appears at an even pace while
an answer arrives, and the array and its messages stay the same objects until
they change, so rows can be wrapped in `React.memo`. Do not change them; use
`agent.setMessages` or `agent.addMessage`. `agent.messages` has everything that
arrived so far, also what is not shown yet.

### `useAgentContext`

```ts
declare function useAgentContext(options: {
  description: string;
  value: JsonSerializable;
}): void;
```

Registers while mounted and unregisters on cleanup.

### `useFrontendTool`

```ts
declare function useFrontendTool<T extends Record<string, unknown>>(
  tool: ReactFrontendTool<T>,
  deps?: ReadonlyArray<unknown>,
): void;
```

<!-- props of ReactFrontendTool -->

| Property       | Description                                                                |
| -------------- | -------------------------------------------------------------------------- |
| `name`         | What the model calls it                                                    |
| `description`  | What it does, for the model                                                |
| `parameters`   | A schema. The handler gets what the schema makes of the arguments          |
| `handler`      | `(args, toolCall, { signal }) => Promise<unknown>`                         |
| `followUp`     | `false` keeps the agent from going on after the tool                       |
| `waitsForUser` | It only waits for the user, so it may start again after the app was closed |
| `agentId`      | Only for this agent                                                        |
| `render`       | Its card                                                                   |

### `useApproval`

```ts
declare function useApproval<T extends Record<string, unknown>>(options: {
  name: string;
  description?: string;
  parameters?: z.ZodType<T>;
  agentId?: string;
  followUp?: boolean;
  /** Defaults to the name of the tool. */
  title?: string | ((args: Partial<T>) => string);
  /** Defaults to all arguments. */
  details?: (args: Partial<T>) => { label: string; value: string }[];
  approveLabel?: string;
  declineLabel?: string;
  isDestructive?: boolean;
}): void;
```

The agent gets `{ approved: true }` or `{ approved: false }`. See
[Approvals](approvals.md).

### `useHumanInTheLoop`

```ts
declare function useHumanInTheLoop<T extends Record<string, unknown>>(
  tool: ReactHumanInTheLoop<T>,
  deps?: ReadonlyArray<unknown>,
): void;
```

Same registration fields as a frontend tool, except `handler` is managed by
Ajora and `render` is required. The interactive renderer receives `respond`
while the tool is executing, and the `toolCallId` it belongs to. A call that was
open when the app was closed is asked again.

### `useSuggestions`

```ts
declare function useSuggestions(options?: { agentId?: string }): {
  suggestions: Suggestion[];
  reloadSuggestions: () => void;
  clearSuggestions: () => void;
  isLoading: boolean;
};
```

### `useConfigureSuggestions`

Takes instructions for the agent, or a fixed list, while the component is there.
[Suggestions](chat-ui.md#suggestions) explains them.

| Option                             | For          | Default                                                                       |
| ---------------------------------- | ------------ | ----------------------------------------------------------------------------- |
| `instructions`                     | Instructions | required                                                                      |
| `minSuggestions`, `maxSuggestions` | Instructions | 1 and 3                                                                       |
| `titleDescription`                 | Instructions | Asks for short button labels                                                  |
| `providerAgentId`                  | Instructions | `"default"`: the agent that makes them                                        |
| `suggestions`                      | A list       | required. `{ title, message, id?, icon?, iconFamily? }`                       |
| `available`                        | Both         | `"after-first-message"` for instructions, `"before-first-message"` for a list |
| `consumerAgentId`                  | Both         | All agents: whose chat shows them                                             |

### `useHistory`

```ts
declare function useHistory(options: {
  agentId?: string;
  threadId?: string | null;
  pageSize?: number;
}): {
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: AjoraError | null;
  loadMore: () => Promise<void>;
  reload: () => Promise<void>;
  retry: () => Promise<void>; // repeats the load that failed
};
```

The default page size is 50.

### `useThreads`

```ts
declare function useThreads(options: {
  agentId?: string;
  resourceId: string;
  pageSize?: number;
}): {
  threads: ThreadRecord[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: AjoraError | null;
  loadMore: () => Promise<void>;
  reload: () => Promise<void>;
  createThread: (
    request?: Omit<CreateThreadRequest, "signal">,
  ) => Promise<ThreadRecord>;
};
```

The default page size is 20.

### `useLiveThinking`

```ts
declare function useLiveThinking(options?: { agentId?: string }): {
  title?: string;
  text: string;
  isActive: boolean;
};
```

### `useIsReconnecting`

```ts
declare function useIsReconnecting(options?: { agentId?: string }): boolean;
```

Whether the connection of the current answer broke and is being repaired. See
[Offline](offline-and-resume.md#going-on-with-an-answer).

### `useAttachmentUploader`

```ts
declare function useAttachmentUploader(options: {
  uploadAttachment?: UploadAttachmentFn;
  limits?: AttachmentLimits;
  /** Keep the attachments elsewhere. Another `key` is another list. */
  draft?: {
    key: string;
    attachments: FileAttachment[];
    onChange: (attachments: FileAttachment[]) => void;
  };
}): {
  attachments: FileAttachment[];
  add: (files: FileAttachment[]) => {
    accepted: FileAttachment[];
    rejected: Array<{ file: FileAttachment; reason: string }>;
  };
  remove: (id: string) => void;
  retry: (id: string) => void;
  clear: () => void;
  restore: (files: FileAttachment[]) => void;
  allSettled: boolean;
  isUploading: boolean;
  hasErrors: boolean;
};
```

### `useAjoraHaptics`

```ts
declare function useAjoraHaptics(): {
  impactLight: () => void;
  impactMedium: () => void;
  notifySuccess: () => void;
  notifyError: () => void;
};
```

Callbacks no-op unless the provider sets `preferences.hapticsEnabled` and
`expo-haptics` is installed.

### Renderer hooks

- `useRenderToolCall()` returns
  `({ toolCall, toolMessage? }) => ReactElement | null`.
- `useRenderActivityMessage()` returns
  `{ renderActivityMessage, findRenderer }`.
- `useRenderCustomMessages()` returns a message renderer or `null` when no
  chat configuration exists.

## Themes

| Export                                                                 | What it is                                     |
| ---------------------------------------------------------------------- | ---------------------------------------------- |
| `AjoraThemeProvider`                                                   | `theme` and `darkMode` for everything below it |
| `createAjoraTheme`                                                     | A complete theme from a partial one            |
| `themePresets`, `lightTheme`, `darkTheme`                              | Ready-made themes                              |
| `createPresetTheme`, `getVariantConfig`, `getSizeConfig`               | Themes by density and size                     |
| `useAjoraTheme`, `useAjoraColors`, `useAjoraSpacing`                   | The current theme, for components of your own  |
| `AjoraTheme`, `AjoraThemeCustomization`, `AjoraColors`                 | Types                                          |
| `AjoraTypography`, `AjoraSpacing`, `AjoraBorderRadius`, `AjoraShadows` | Types                                          |

[Theming](theming-and-customization.md) has examples.

## Errors

`AjoraError`, `AjoraErrorKind`, `AjoraErrorEvent`, `AjoraCoreErrorCode` and `DescribeError` are described in
[Error handling](error-handling.md).

## Tools and cards

| Export                                     | What it is                                                         |
| ------------------------------------------ | ------------------------------------------------------------------ |
| `defineToolCallRenderer`                   | A card for a tool, with typed arguments                            |
| `ReactToolCallRenderer`                    | Its type, for `renderToolCalls`                                    |
| `ReactActivityMessageRenderer`             | A card without a tool, for `renderActivityMessages`                |
| `ReactCustomMessageRenderer`               | Something before or after each message, for `renderCustomMessages` |
| `ReactFrontendTool`, `ReactHumanInTheLoop` | Tools for the provider instead of a hook                           |
| `ToolCallStatus`                           | `"inProgress"`, `"executing"` or `"complete"`                      |
| `SOURCES_ACTIVITY`, `AjoraSource`          | [The sources of an answer](hooks-and-tools.md#sources)             |

## Messages

`Message`, `UserMessage`, `AssistantMessage`, `ToolMessage`, `ReasoningMessage`, `ActivityMessage`, `ToolCall`,
`AbstractAgent` and `AgentSubscriber` are the types of AG-UI 1.x. Import them from here, so that the app needs no
AG-UI package of its own.
