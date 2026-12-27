# Performance

The chat is made for long conversations and fast answers:

- Only the messages near the screen are drawn, with
  [FlashList](https://shopify.github.io/flash-list/).
- Text that arrives is shown at an even pace, and the screen follows at most 30 times a second,
  however many pieces the model sends.
- While an answer arrives, only that answer is drawn again.
- Earlier messages are loaded in pages.

## Keep it that way

**Keep what you pass stable.** A new component or array on every render makes React build that part
again, and cards lose their state. Put them outside of your component:

```tsx
import {
  Ajora,
  defineToolCallRenderer,
  WildcardToolCallRender,
} from "@ajora/react-native";
import { Text } from "react-native";
import { z } from "zod";

const weather = defineToolCallRenderer({
  name: "get_weather",
  args: z.object({ city: z.string() }),
  render: ({ args }) => <Text>{args.city}</Text>,
});

// Outside of the component, so they are the same on every render.
const provider = { renderToolCalls: [weather, WildcardToolCallRender] };
const chat = { labels: { chatEmptyStateTitle: "Where to next?" } };

export default function AssistantScreen() {
  return (
    <Ajora
      url={process.env.EXPO_PUBLIC_AJORA_URL}
      provider={provider}
      chat={chat}
    />
  );
}
```

**Subscribe to what you need.** `useAgent()` draws a component again for each change of the messages.
A component that only shows whether an answer is due does not need that:

```tsx
import { useAgent, UseAgentUpdate } from "@ajora/react-native";
import { Text } from "react-native";

const updates = [UseAgentUpdate.OnRunStatusChanged];

export function Status() {
  const { agent } = useAgent({ updates });
  return <Text>{agent.isRunning ? "Answering" : "Ready"}</Text>;
}
```

**Keep renderers cheap.** A text renderer runs for each step of an answer. In a
[list of your own](own-ui.md), wrap rows in `React.memo`: messages stay the same objects until they
change.

**Mind the suggestions.** Each request for dynamic suggestions is a model run. See
[Suggestions](chat-ui.md#suggestions) for when they are asked for.

## Measure

Measure a release build, or at least `npx expo start --no-dev --minify`. Development code is several
times slower.

The example app has a [speed test](../example-app/README.md#speed-test): a chat of 500 messages, into
which the demo agent writes three answers. It shows the time to open the chat, dropped frames, blocked
time and needless redraws, next to a target for each.

**We have no results for low-cost phones yet**, so there are no numbers here. If your users have such
phones, run the test on one before you decide.
