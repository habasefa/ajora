# Hooks and tools

Hooks let you connect application state and native UI to an agent. All hooks
that read agent state must be rendered beneath `AjoraProvider`; hooks that use
the active chat configuration also need to be beneath `AjoraChat`,
`AjoraPopup`, or `AjoraSidebar`.

## Hook map

| Hook                       | What it does                                                    |
| -------------------------- | --------------------------------------------------------------- |
| `useAgent`                 | Returns an agent instance and subscribes to selected updates    |
| `useAgentContext`          | Makes JSON-serializable app state available to the agent        |
| `useFrontendTool`          | Registers a client-side tool and optional renderer              |
| `useApproval`              | A tool with which the agent asks for permission                 |
| `useHumanInTheLoop`        | The same with your own component, for any question              |
| `useInterrupts`            | What an agent on the server asks before it goes on              |
| `useChat`                  | A conversation without a user interface                         |
| `useSuggestions`           | Reads, reloads, and clears suggestions                          |
| `useConfigureSuggestions`  | Registers dynamic or static suggestion configuration            |
| `useHistory`               | Loads and paginates persisted thread messages                   |
| `useThreads`               | Lists and creates threads on servers that expose the thread API |
| `useAgentMessages`         | Returns the messages for a chat screen of your own              |
| `useLiveThinking`          | Reads the current in-flight thinking stream                     |
| `useAttachmentUploader`    | Owns upload validation, cancellation, progress, and retry state |
| `useAjoraHaptics`          | Provides preference-gated native haptic callbacks               |
| `useRenderToolCall`        | Returns the active tool-call renderer function                  |
| `useRenderActivityMessage` | Returns `renderActivityMessage` and `findRenderer`              |
| `useRenderCustomMessages`  | Returns the active custom-message renderer function             |

## Read an agent

```tsx
import {
  UseAgentUpdate,
  useAgent,
  useAgentMessages,
} from "@ajora/react-native";
import { Text } from "react-native";

export function Status() {
  const messages = useAgentMessages({ agentId: "default" });
  const { agent } = useAgent({
    agentId: "default",
    updates: [UseAgentUpdate.OnRunStatusChanged],
  });

  return (
    <Text>
      {messages.length} messages{agent.isRunning ? ", answering" : ""}
    </Text>
  );
}
```

Omit `updates` to subscribe to messages, state, and run status. Pass
`updates: []` when you only need the agent reference and do not want the hook
to trigger UI updates.

## Provide app context

`useAgentContext` adds serializable context while the component is mounted:

```tsx
import { useAgentContext } from "@ajora/react-native";

type Account = { id: string; plan: string; locale: string };

export function AccountContext({ account }: { account: Account }) {
  useAgentContext({
    description: "The signed-in account and current subscription plan",
    value: {
      id: account.id,
      plan: account.plan,
      locale: account.locale,
    },
  });

  return null;
}
```

The description should tell the model how to interpret the value. The value
must be JSON-serializable. Do not put tokens, passwords, or sensitive data in
client context unless your runtime and privacy model are designed for it.

## Define a frontend tool

Frontend tools are executed in the mobile app. Declare the same tool name and
arguments in the agent's tool catalog, then register the mobile handler:

```tsx
import { useFrontendTool } from "@ajora/react-native";
import { Linking } from "react-native";
import { z } from "zod";

const openOrderArgs = z.object({
  orderId: z.string().describe("The order to open"),
});

export function OrderTool() {
  useFrontendTool({
    name: "open_order",
    description: "Open an order in the native account screen",
    parameters: openOrderArgs,
    handler: async ({ orderId }, _toolCall, { signal }) => {
      if (signal.aborted) return;
      await Linking.openURL(`myapp://orders/${orderId}`);
      return { opened: true };
    },
  });

  return null;
}
```

Important properties:

- `name` identifies the tool and should be stable.
- `description` helps the agent decide when to call it.
- `parameters` is a Zod schema used for typing, rendering, and validation. The
  handler receives the parsed arguments, so a plain `z.object` drops keys it
  does not declare. When the arguments are invalid the handler is not called;
  the agent gets an error result that it can correct.
- `handler` returns a value that becomes the tool result. Its third argument is
  `{ signal }`, an `AbortSignal` that is aborted when the user stops the run.
  Pass it to `fetch` or check it before irreversible work.
- `followUp` can request a follow-up agent turn when supported by the runtime.
- `agentId` scopes the tool to one agent.

Use the optional dependency array when the registration depends on changing
non-function values:

```tsx
function WorkspaceOrderTool({
  selectedWorkspaceId,
}: {
  selectedWorkspaceId: string;
}) {
  useFrontendTool(
    {
      name: "open_workspace_order",
      description: "Open the selected workspace's order",
      handler: async () => ({ workspaceId: selectedWorkspaceId }),
    },
    [selectedWorkspaceId],
  );

  return null;
}
```

Tool handlers should be small, fail safely, and never assume that model-provided
arguments are trusted authorization. Check permissions in your APIs.

## Render a tool call

Attach `render` to the tool to replace the default tool UI:

```tsx
const argsSchema = z.object({ orderId: z.string() });

function OrderToolWithRenderer() {
  useFrontendTool({
    name: "open_order",
    description: "Open an order",
    parameters: argsSchema,
    handler: async ({ orderId }) => ({ orderId }),
    render: ({ args, status, result }) => {
      if (status === "inProgress") {
        return <Text>Preparing order {args.orderId}...</Text>;
      }
      if (status === "executing") {
        return <Spinner label={`Opening ${args.orderId}`} />;
      }
      return <Text>Order result: {result}</Text>;
    },
  });

  return null;
}
```

The renderer receives a discriminated status:

| Status       | Meaning                               | Argument type       |
| ------------ | ------------------------------------- | ------------------- |
| `inProgress` | Tool arguments may still be streaming | `Partial<T>`        |
| `executing`  | The client handler is running         | `T`                 |
| `complete`   | The tool result is available          | `T` + string result |

Only access required fields after the status becomes `executing`. Keep the
renderer cheap because partial arguments can arrive incrementally.

## Approvals

Before an agent does something that matters, the user should see what it is, and
say yes. Where the tool runs decides how:

### The tool runs on the server

Nothing to do in the app. When the agent stops with an AG-UI interrupt, for
example for a Mastra tool with `requireApproval: true`, `AjoraChat` shows a card
with the tool and its arguments, and the server goes on with the user's answer.
This is the one to use for payments, deleting and sending: the server enforces it.

A tool that asks for something else than a yes or no works too. From the
`responseSchema` of the interrupt, the chat makes a choice (`enum`) or a text
field. For anything more, or a card of your own, use `renderInterrupt`:

```tsx
import {
  Ajora,
  AjoraApprovalCard,
  type RenderInterrupt,
} from "@ajora/react-native";

const renderInterrupt: RenderInterrupt = ({
  toolName,
  args,
  answer,
  isAnswered,
}) =>
  toolName === "refund" ? (
    <AjoraApprovalCard
      title={`Refund $${args.amount}?`}
      details={[{ label: "Order", value: String(args.orderId) }]}
      state={isAnswered ? "sending" : "waiting"}
      onApprove={() => answer({ approved: true })}
      onDecline={() => answer({ approved: false })}
    />
  ) : undefined; // The default card for all others

export function SupportScreen() {
  return (
    <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} chat={{ renderInterrupt }} />
  );
}
```

### The tool runs in the app

`useApproval` gives the agent a tool that asks. It gets `{ approved: true }` or
`{ approved: false }`:

```tsx
import { Ajora, useApproval } from "@ajora/react-native";
import { z } from "zod";

function DeletePhotos() {
  useApproval({
    name: "ask_to_delete_photos",
    description: "Ask the user before deleting photos from this phone",
    parameters: z.object({ album: z.string(), count: z.number() }),
    title: ({ count }) => `Delete ${count ?? "these"} photos?`,
    details: ({ album }) => (album ? [{ label: "Album", value: album }] : []),
    approveLabel: "Delete",
    isDestructive: true,
  });
  return null;
}

export function PhotosScreen() {
  return (
    <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL}>
      <DeletePhotos />
    </Ajora>
  );
}
```

The answer passes through the model. A server must therefore never take it as
proof that the user agreed.

### Another question

`useHumanInTheLoop` is the same with your own component. The agent waits until it
calls `respond`:

```tsx
import { useHumanInTheLoop } from "@ajora/react-native";
import { Pressable, Text, View } from "react-native";
import { z } from "zod";

export function PickTime() {
  useHumanInTheLoop({
    name: "pick_time",
    description: "Let the user pick one of the free times",
    parameters: z.object({ times: z.array(z.string()) }),
    render: ({ args, status, result, respond }) =>
      status === "complete" ? (
        <Text>{result}</Text>
      ) : (
        <View>
          {args.times?.map((time) => (
            <Pressable
              key={time}
              accessibilityRole="button"
              disabled={!respond}
              onPress={() => respond?.({ time })}
            >
              <Text>{time}</Text>
            </Pressable>
          ))}
        </View>
      ),
  });
  return null;
}
```

Several calls can wait at the same time: `respond` answers the call its card was
rendered for, and only the first answer counts. The card may unmount and mount
again, for example while scrolling, without affecting the call.

A request can also end without an answer, when the user stops the run or the
component that called the hook unmounts. The agent is then told that the user
did not answer, not that they declined. Mount the hook where it outlives a
pending request.

A request that was open when the app was closed can still be answered: once the
thread is opened again, its card gets `respond` as before, and the agent goes on
with the answer. For that, the server has to store the thread, and the hook has
to be mounted together with the chat. A request is not asked again after the user
has sent another message.

Ordinary frontend tools are not run again, since they may have done their work
before the app was closed. If one was open together with a request, the agent is
told that its outcome is unknown. A frontend tool of your own that does nothing
but wait for the user can set `waitsForUser: true` to be started again.

## Cards from the agent

An agent can also show something without calling a tool, with an AG-UI activity
message: `{ role: "activity", activityType, content }`. Give the provider a
renderer for each type. Cards are part of the history, so they are there again
when the chat is opened later.

```tsx
import {
  Ajora,
  defineToolCallRenderer,
  type ReactActivityMessageRenderer,
} from "@ajora/react-native";
import { Text } from "react-native";
import { z } from "zod";

const flight: ReactActivityMessageRenderer<{ from: string; to: string }> = {
  activityType: "flight",
  content: z.object({ from: z.string(), to: z.string() }),
  render: ({ content }) => (
    <Text>
      {content.from} → {content.to}
    </Text>
  ),
};

// A card for a tool that runs on the server.
const weather = defineToolCallRenderer({
  name: "get_weather",
  args: z.object({ city: z.string() }),
  render: ({ args, status, result }) => (
    <Text>{status === "complete" ? result : `Weather in ${args.city}…`}</Text>
  ),
});

// Outside of the component: a new array each time would redraw all cards.
const provider = {
  renderActivityMessages: [flight],
  renderToolCalls: [weather],
};

export function TripScreen() {
  return <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} provider={provider} />;
}
```

`Ajora` lists the steps of an agent, with its arguments and results to open, and
your `renderToolCalls` replace that list. Add `WildcardToolCallRender` to them to
keep it for the other tools. `AjoraProvider` shows no tool without a renderer.

### Sources

What an answer is based on is a card of the type `ajora.sources`, with
`{ sources: [{ title, url? }] }`, sent after the answer. The chat shows it as a
list below the answer. `@ajora/server/mastra` makes it from the source parts of
the model.

## Suggestions

Read suggestions in custom UI:

```tsx
function SuggestionsStatus() {
  const { suggestions, isLoading, reloadSuggestions } = useSuggestions({
    agentId: "default",
  });

  return <Text>{isLoading ? "Loading" : `${suggestions.length} ideas`}</Text>;
}
```

Configure generated suggestions:

```tsx
function FollowUpSuggestions() {
  useConfigureSuggestions({
    instructions: "Suggest concise follow-up questions.",
    minSuggestions: 1,
    maxSuggestions: 3,
    available: "after-first-message",
    consumerAgentId: "default",
  });

  return null;
}
```

Or provide static suggestions:

```tsx
function StaticSuggestions() {
  useConfigureSuggestions({
    suggestions: [
      { title: "Track order", message: "Where is my order?" },
      { title: "Returns", message: "How do returns work?" },
    ],
    available: "before-first-message",
  });

  return null;
}
```

## History and threads

See [Chat UI: History](chat-ui.md#history) for `useHistory`.

`useThreads` is optional and server-specific:

```tsx
function ThreadList({ currentUserId }: { currentUserId: string }) {
  const { threads, isLoading, hasMore, loadMore } = useThreads({
    agentId: "default",
    resourceId: currentUserId,
    pageSize: 20,
  });

  return isLoading ? <Spinner /> : <ThreadPicker threads={threads} />;
}
```

Use one stable `resourceId` per user scope. The runtime must expose compatible
thread endpoints; otherwise implement thread listing in your own service layer
and feed the resulting IDs into `AjoraChat`.

## Thinking and haptics

`useLiveThinking` returns what the agent is thinking until its answer starts:

```tsx
function ThinkingStatus() {
  const { title, text, isActive } = useLiveThinking({ agentId: "default" });

  return isActive ? <Text>{title ?? text}</Text> : null;
}
```

Thinking can contain sensitive model output. Render it only after an explicit
product and privacy decision.

Haptics are off by default. Opt in at the provider and install `expo-haptics`:

```tsx
<AjoraProvider runtimeUrl={runtimeUrl} preferences={{ hapticsEnabled: true }}>
  {children}
</AjoraProvider>
```

Use `useAjoraHaptics()` for your own preference-consistent feedback.

## Next

- Apply [themes and uploader configuration](theming-and-customization.md).
- Check exact hook signatures in the [API reference](api-reference.md).
