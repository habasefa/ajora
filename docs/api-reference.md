# API reference

This reference describes the public entry point:

```tsx
import { AjoraChat, useAgent } from "@ajora/react-native";
```

TypeScript definitions in the installed package are the
canonical source when a type and this guide differ.

## Components

### `Ajora`

A complete chat with everything it needs around it. Give it `url` or `demo`.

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

Root provider for runtime connection and shared agent state.

| Prop                      | Type                                  | Default          | Description                                               |
| ------------------------- | ------------------------------------- | ---------------- | --------------------------------------------------------- |
| `children`                | `ReactNode`                           | required         | Descendants that use Ajora                                |
| `runtimeUrl`              | `string`                              | —                | Runtime endpoint; required unless using a local dev agent |
| `headers`                 | `Record<string, string>`              | `{}`             | Headers sent with runtime requests                        |
| `properties`              | `Record<string, unknown>`             | `{}`             | Application properties forwarded to the runtime           |
| `useSingleEndpoint`       | `boolean`                             | `false`          | Selects single AG-UI endpoint transport                   |
| `agents__unsafe_dev_only` | `Record<string, AbstractAgent>`       | `{}`             | Local development agents; not a production server         |
| `renderToolCalls`         | `ReactToolCallRenderer<any>[]`        | —                | Stable tool renderer registry                             |
| `renderActivityMessages`  | `ReactActivityMessageRenderer<any>[]` | —                | Stable activity renderer registry                         |
| `renderCustomMessages`    | `ReactCustomMessageRenderer[]`        | —                | Stable custom-message renderer registry                   |
| `frontendTools`           | `ReactFrontendTool[]`                 | —                | Stable static frontend tool registry                      |
| `humanInTheLoop`          | `ReactHumanInTheLoop[]`               | —                | Stable static interactive-tool registry                   |
| `uploadAttachment`        | `UploadAttachmentFn`                  | —                | Enables attachments and uploads local files               |
| `attachmentLimits`        | `AttachmentLimits`                    | package defaults | Validates count, size, and MIME types                     |
| `maxFollowUpRuns`         | `number`                              | `25`             | Automatic runs in a row with frontend tool results        |
| `preferences`             | `Partial<AjoraRuntimePreferences>`    | package defaults | Client preferences such as haptics                        |
| `iconFamilies`            | `AjoraIconFamilies`                   | Ionicons         | Icon components that suggestions use by name              |
| `storage`                 | `AjoraStorage`                        | —                | Keeps [drafts](core-concepts.md) when the app is closed   |
| `storageKey`              | `string`                              | `"ajora"`        | Key in `storage`; include the user's ID                   |
| `onError`                 | `(event: AjoraErrorEvent) => void`    | —                | Called once for each [failure](error-handling.md)         |

Attachment defaults allow 10 files, 25 MiB per file, and JPEG, PNG, WebP,
HEIC, PDF, or plain text. Override individual fields as needed.

Nested `children` can use `useAjora()` to read:

```ts
const {
  ajora,
  executingToolCallIds,
  runtimeConnectionStatus,
  attachmentsEnabled,
  uploadAttachment,
  attachmentLimits,
} = useAjora();
```

### `AjoraChat`

High-level chat component. It selects an agent, connects a thread, loads
history, renders suggestions, submits turns, and manages draft and error state.

| Prop                    | Type                                         | Default          | Description                          |
| ----------------------- | -------------------------------------------- | ---------------- | ------------------------------------ |
| `agentId`               | `string`                                     | `"default"`      | Runtime agent to use                 |
| `modelId`               | `string`                                     | runtime fallback | Model ID for runs                    |
| `threadId`              | `string`                                     | generated UUID   | Persisted conversation ID            |
| `isNewThread`           | `boolean`                                    | no `threadId`    | Open on the empty state, not loading |
| `labels`                | `Partial<AjoraChatLabels>`                   | English defaults | UI and accessibility copy            |
| `starterSuggestions`    | `Suggestion[]`                               | —                | Suggestions for the empty state      |
| `suggestions`           | `Suggestion[]`                               | configured ones  | Suggestions after an answer          |
| `textSelectable`        | `boolean`                                    | renderer default | Whether message text can be selected |
| `isLoading`             | `boolean`                                    | `false`          | App-owned loading state              |
| `isModalDefaultOpen`    | `boolean`                                    | `true`           | Initial open state for shell configs |
| `inputProps`            | `Partial<AjoraChatInputProps>`               | —                | Composer configuration               |
| `style`                 | `StyleProp<ViewStyle>`                       | —                | Root view style                      |
| `safeAreaEdges`         | `("top" \| "right" \| "bottom" \| "left")[]` | none             | Screen edges the chat reaches        |
| `onSendError`           | `(error: AjoraError) => void`                | —                | Called when a run fails              |
| `describeError`         | `DescribeError`                              | labels           | Text and button for an error         |
| `textRenderer`          | `(props) => ReactNode`                       | —                | Renders both message roles           |
| `userTextRenderer`      | `(props) => ReactNode`                       | —                | Renders only user text               |
| `assistantTextRenderer` | `(props) => ReactNode`                       | —                | Renders only assistant text          |
| `onRegenerate`          | `(message: AssistantMessage) => void`        | internal         | Overrides regeneration               |
| `onMessageLongPress`    | `(message: Message) => void`                 | internal         | Overrides long-press behavior        |
| `autoScroll`            | `boolean`                                    | internal default | Follow new and streaming content     |
| `showThinkingIndicator` | `boolean`                                    | internal default | Show active-run thinking UI          |
| `showEmptyState`        | `boolean`                                    | internal default | Show empty chat UI                   |
| `showLoadingState`      | `boolean`                                    | internal default | Show loading UI                      |

Text renderers have the type `AjoraTextRenderer`. `streaming` is true while the
assistant is still writing the message:

```ts
type AjoraTextRenderer = (props: {
  content: string;
  streaming?: boolean;
}) => React.ReactNode;
```

#### Chat slots

Pass a component, partial default props, or a supported class string:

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

`chatView` replaces the complete view. Slots named in the view take priority
over a rest prop with the same name.

### `AjoraPopup`

Extends the chat props except `chatView`.

| Additional prop | Type       | Description               |
| --------------- | ---------- | ------------------------- |
| `defaultOpen`   | `boolean`  | Initial modal state       |
| `header`        | slot props | Replaces the modal header |

The popup includes `AjoraChatToggleButton` and an animated modal.

### `AjoraSidebar`

Extends the chat props except `chatView`.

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

Check the exported `*Props` type for each component before composing it outside
the high-level shells.

## Composer

### `AjoraChatInput`

Common props:

| Prop                          | Type                                      | Description                                             |
| ----------------------------- | ----------------------------------------- | ------------------------------------------------------- |
| `value`                       | `string`                                  | Controlled text value                                   |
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
| `onMentionSelect`             | `(suggestion) => void`                    | Mention selection                                       |
| `MentionSuggestionsComponent` | component                                 | Replaces the mention list                               |
| `showAddButton`               | `boolean`                                 | Show add affordance                                     |
| `onAddPress`                  | `() => void`                              | Add button callback                                     |
| `attachmentDraft`             | `AttachmentDraft`                         | Keeps the attachments outside of the composer           |
| `attachmentOptions`           | `AttachmentOption[]`                      | Choices in the attachment sheet                         |
| `attachmentPicker`            | component                                 | Replaces the attachment sheet                           |
| `showSettingsButton`          | `boolean`                                 | Show settings affordance                                |
| `onSettingsPress`             | `() => void`                              | Replaces opening the agent picker                       |
| `settingsButton`              | `ReactElement`                            | Replaces the settings button and agent picker           |
| `style`                       | `StyleProp<ViewStyle>`                    | Root style                                              |

Subcomponent slots include `textInput`, `sendButton`, `stopButton`,
`startTranscribeButton`, `audioRecorder`, and `children`. For a microphone, use
`voiceInput`. `audioRecorder` is an element of your own that takes the place of the
text input while `mode` is `"transcribe"`.

`onSubmitMessage` also receives `restore`, which puts the message back into the
composer. See [Errors](chat-ui.md#errors).

## Hooks

### `useAgent`

```ts
useAgent(options?: {
  agentId?: string;
  updates?: UseAgentUpdate[];
}): { agent: AbstractAgent }
```

`UseAgentUpdate` values:

- `OnMessagesChanged`
- `OnStateChanged`
- `OnRunStatusChanged`

While an answer arrives, the component redraws at most 30 times per second.

### `useChat`

```ts
useChat(options?: { agentId?: string; threadId?: string; modelId?: string }): {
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
}
```

For a [screen that you draw yourself](own-ui.md).

### `useInterrupts`

```ts
useInterrupts(options?: { agentId?: string }): {
  interrupts: Interrupt[];
  answer: (interruptId: string, payload: unknown) => void;
  cancel: (interruptId: string) => void;
  isAnswered: (interruptId: string) => boolean;
}
```

What the agent asks before it goes on. It goes on once every interrupt has an
answer. An approval is answered with `{ approved: true }` or `{ approved: false }`.

### `useAgentMessages`

```ts
useAgentMessages(options?: { agentId?: string }): Message[]
```

The messages for a chat screen of your own. Text appears at an even pace while
an answer arrives, and the array and its messages stay the same objects until
they change, so rows can be wrapped in `React.memo`. Do not change them; use
`agent.setMessages` or `agent.addMessage`. `agent.messages` has everything that
arrived so far, also what is not shown yet.

### `useAgentContext`

```ts
useAgentContext({
  description: string;
  value: JsonSerializable;
}): void
```

Registers while mounted and unregisters on cleanup.

### `useFrontendTool`

```ts
useFrontendTool<T extends Record<string, unknown>>(
  tool: ReactFrontendTool<T>,
  deps?: ReadonlyArray<unknown>,
): void
```

`ReactFrontendTool<T>` extends:

```ts
{
  name: string;
  description?: string;
  parameters?: z.ZodType<T>;
  handler?: (
    args: T,
    toolCall: ToolCall,
    options: { signal: AbortSignal },
  ) => Promise<unknown>;
  followUp?: boolean;
  /** Only waits for the user, so it may start again after a restart. */
  waitsForUser?: boolean;
  agentId?: string;
  render?: ReactToolCallRenderer<T>["render"];
}
```

### `useApproval`

```ts
useApproval<T extends Record<string, unknown>>(options: {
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
}): void
```

The agent gets `{ approved: true }` or `{ approved: false }`. See
[Approvals](hooks-and-tools.md#approvals).

### `useHumanInTheLoop`

```ts
useHumanInTheLoop<T extends Record<string, unknown>>(
  tool: ReactHumanInTheLoop<T>,
  deps?: ReadonlyArray<unknown>,
): void
```

Same registration fields as a frontend tool, except `handler` is managed by
Ajora and `render` is required. The interactive renderer receives `respond`
while the tool is executing, and the `toolCallId` it belongs to. A call that was
open when the app was closed is asked again.

### `useSuggestions`

```ts
useSuggestions(options?: { agentId?: string }): {
  suggestions: Suggestion[];
  reloadSuggestions: () => void;
  clearSuggestions: () => void;
  isLoading: boolean;
}
```

### `useConfigureSuggestions`

Accepts either:

```ts
{
  instructions: string;
  minSuggestions?: number;
  maxSuggestions?: number;
  available?: SuggestionAvailability;
  providerAgentId?: string;
  consumerAgentId?: string;
}
```

or:

```ts
{
  suggestions: Array<{
    id?: string;
    title: string;
    message: string;
    icon?: IconName;
    iconFamily?: IconFamily;
  }>;
  available?: SuggestionAvailability;
  consumerAgentId?: string;
}
```

`SuggestionAvailability` is `"before-first-message"`,
`"after-first-message"`, `"always"`, or `"disabled"`.

### `useHistory`

```ts
useHistory({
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
}
```

The default page size is 50.

### `useThreads`

```ts
useThreads({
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
}
```

The default page size is 20.

### `useLiveThinking`

```ts
useLiveThinking(options?: {
  agentId?: string;
}): {
  title?: string;
  text: string;
  isActive: boolean;
}
```

### `useAttachmentUploader`

```ts
useAttachmentUploader({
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
}
```

### `useAjoraHaptics`

```ts
useAjoraHaptics(): {
  impactLight: () => void;
  impactMedium: () => void;
  notifySuccess: () => void;
  notifyError: () => void;
}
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

Theme exports include:

- `AjoraThemeProvider`
- `lightTheme`, `darkTheme`
- `createAjoraTheme`
- `themePresets`
- `createPresetTheme`, `getVariantConfig`, `getSizeConfig`
- `useAjoraTheme`, `useAjoraColors`, `useAjoraSpacing`
- `AjoraTheme`, `AjoraColors`, `AjoraTypography`, `AjoraSpacing`,
  `AjoraBorderRadius`, `AjoraShadows`

Read the [theming guide](theming-and-customization.md) for complete examples.

## Tool and renderer types

Exported types include:

- `FrontendTool<T>`
- `ReactFrontendTool<T>`
- `ReactHumanInTheLoop<T>`
- `ReactToolCallRenderer<T>`
- `ReactActivityMessageRenderer<T>`
- `ReactCustomMessageRenderer`
- `ToolCallStatus`
- `defineToolCallRenderer`

`ToolCallStatus` is `"inProgress"`, `"executing"`, or `"complete"`.

## Other utilities

The package also exports file helpers, slot utilities, theme presets,
animation config helpers, accessibility config helpers, and uploader types.
For package-level composition, those helpers are supported from the root
import; do not rely on internal file paths.
