# Tools and generative UI

An agent can do more than write. It can call tools, on your server or in the app, and its work can appear as
components of yours.

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/tools-light.webp" alt="A finished answer. Above it are three steps: Searching the web, Reading a page, and one that failed. Below it are two sources" width="300" />

| You want                                          | Use                                                |
| ------------------------------------------------- | -------------------------------------------------- |
| The agent to use the phone or your app            | [`useFrontendTool`](#a-tool-in-the-app)            |
| A card for a tool, wherever it runs               | [`defineToolCallRenderer`](#a-card-for-a-tool)     |
| A card without a tool                             | [An activity](#a-card-without-a-tool)              |
| The user to say yes first, or to answer something | [Approvals](approvals.md)                          |
| The agent to know what is on the screen           | [`useAgentContext`](#tell-the-agent-about-the-app) |
| What an answer is based on                        | [Sources](#sources)                                |

The hooks work in any component inside `Ajora` or `AjoraProvider`. The tool is there while the component is.

## A tool in the app

```tsx
import { Ajora, useFrontendTool } from "@ajora/react-native";
import { Linking } from "react-native";
import { z } from "zod";

function OrderTool() {
  useFrontendTool({
    name: "open_order",
    description: "Open an order on the account screen",
    parameters: z.object({
      orderId: z.string().describe("The order to open"),
    }),
    handler: async ({ orderId }, _toolCall, { signal }) => {
      if (signal.aborted) return;
      await Linking.openURL(`myapp://orders/${orderId}`);
      return { opened: true };
    },
  });
  return null;
}

export function SupportScreen() {
  return (
    <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL}>
      <OrderTool />
    </Ajora>
  );
}
```

The app tells the server about the tool with every question, so there is nothing to register there. What `handler`
returns goes back to the agent, which then goes on.

- `description` is what the model decides by. Say what the tool does and when to use it.
- `parameters` is a Zod schema (3.25, or 4 from 4.2), or one of another library with Standard JSON Schema. If the
  model's arguments do not fit, the handler is not called, and the model gets the error to correct itself.
- `signal` is aborted when the user stops the answer. Pass it to `fetch`, or check it before something that cannot be
  undone.
- `followUp: false` keeps the agent from answering again after the tool.
- `agentId` gives the tool to one agent only.

The arguments come from a model. Do not take them for a permission: check in your API what this user may do.

If the tool depends on a value that changes, list it, as for `useEffect`:

```tsx
function CartTool({ shopId }: { shopId: string }) {
  useFrontendTool(
    {
      name: "open_cart",
      description: "Open the cart of the current shop",
      handler: async () => ({ shopId }),
    },
    [shopId],
  );
  return null;
}
```

## A card for a tool

`Ajora` shows what an agent does as a list of steps, one line for each tool. A line opens to the arguments and the
result. A renderer replaces it for one tool:

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/brand-light.webp" alt="A chat in green with a card that shows the weather in large figures" width="260" />

```tsx
import {
  Ajora,
  defineToolCallRenderer,
  WildcardToolCallRender,
} from "@ajora/react-native";
import { Text, View } from "react-native";
import { z } from "zod";

const weather = defineToolCallRenderer({
  name: "get_weather",
  args: z.object({ city: z.string() }),
  render: ({ args, status, result }) => (
    <View style={{ padding: 16, borderRadius: 16, backgroundColor: "#DCEBE3" }}>
      <Text>{args.city ?? "…"}</Text>
      <Text>{status === "complete" ? result : "Looking outside"}</Text>
    </View>
  ),
});

// Outside of the component: a new array each time would redraw all cards.
const provider = { renderToolCalls: [weather, WildcardToolCallRender] };

export function TripScreen() {
  return <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} provider={provider} />;
}
```

It makes no difference whether the tool runs on the server or in the app. `WildcardToolCallRender` keeps the line for all other tools; without it, they are not shown. `AjoraProvider` on its own shows no tool without a renderer.

| `status`     | Meaning                          | `args`              | `result` |
| ------------ | -------------------------------- | ------------------- | -------- |
| `inProgress` | The arguments are still arriving | Some may be missing | –        |
| `executing`  | A tool of the app is running     | Complete            | –        |
| `complete`   | The result is there              | Complete            | A string |

A result that is JSON arrives as text. Parse it, and expect that it can be something else.

A tool in the app can also have its `render` right in `useFrontendTool`.

To change only the names in the list, use `labels.toolNames`:

```tsx
<AjoraChat labels={{ toolNames: { search_web: "Searching the web" } }} />
```

## A card without a tool

An agent can also show something by itself, with an AG-UI activity message:
`{ role: "activity", activityType, content }`. Give the provider a renderer for each type. Cards are part of the
history, so they are there again when the chat is opened later.

```tsx
import { Ajora, type ReactActivityMessageRenderer } from "@ajora/react-native";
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

const provider = { renderActivityMessages: [flight] };

export function FlightScreen() {
  return <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} provider={provider} />;
}
```

## Sources

What an answer is based on is a card of the type `ajora.sources`, with
`{ sources: [{ title, url? }] }`, sent after the answer. The chat shows it as a
list below the answer. `@ajora/server/mastra` makes it from the source parts of
the model.

## Tell the agent about the app

`useAgentContext` sends a value along with every question while the component is there:

```tsx
import { useAgentContext } from "@ajora/react-native";

export function CartContext({ items }: { items: string[] }) {
  useAgentContext({
    description: "What the user has in the cart right now",
    value: { items },
  });
  return null;
}
```

The value has to be JSON. It reaches the model and its provider, so leave out tokens and what the model does not need to
know. It comes from the app, so your server cannot rely on it either.

## What the agent thinks

If your server sends reasoning, the chat shows it above the answer as "Thoughts", to be opened. For an interface of your
own, `useLiveThinking` has it until the answer starts:

```tsx
function Thinking() {
  const { title, text, isActive } = useLiveThinking();
  return isActive ? <Text>{title ?? text}</Text> : null;
}
```

Whether your users should see it is your decision: `sendReasoning` of `MastraAgent` is off by default.

## Haptics

Light vibration while an answer arrives is off by default. Install `expo-haptics` and turn it on, best with a setting for
the user:

```tsx
<Ajora
  url={process.env.EXPO_PUBLIC_AJORA_URL}
  provider={{ preferences: { hapticsEnabled: true } }}
/>
```

## Next

- [Ask before something happens](approvals.md).
- [All hooks, with their types](api-reference.md#hooks).
