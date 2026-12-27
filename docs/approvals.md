# Approvals

Before an agent does something that matters, the user should see what it is and say yes.
Where the tool runs decides how.

| The tool runs  | Use                                      | Who enforces it                        |
| -------------- | ---------------------------------------- | -------------------------------------- |
| On your server | An interrupt. The app shows it by itself | The server                             |
| In the app     | `useApproval`                            | Nobody: the model passes on the answer |

For payments, deleting and sending, use the first one.

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/approval-light.webp" alt="A card asks whether the agent may delete a file. It lists the path and the size, with the buttons Approve and Decline" width="300" />

## The tool runs on the server

There is nothing to do in the app. When the agent stops with an AG-UI interrupt, the chat
shows a card with the tool and its arguments, and the server goes on with the user's
answer. With Mastra, that is one line in the tool:

```ts
import { createTool } from "@mastra/core/tools";
import { z } from "zod";

declare function refund(orderId: string, amount: number): Promise<void>;

export const refundTool = createTool({
  id: "refund",
  description: "Refund an order",
  inputSchema: z.object({ orderId: z.string(), amount: z.number() }),
  requireApproval: true,
  execute: async ({ orderId, amount }) => {
    await refund(orderId, amount);
    return { refunded: true };
  },
});
```

Mastra has to keep the call that waits, so the agent needs
[storage](server.md#mastra).

Only the chat's owner can answer, once, and only until the next message. A question that
was open when the app was closed is there again when the chat is opened.

An agent of your own asks by ending its run with
`outcome: { type: "interrupt", interrupts: [{ id, reason, toolCallId, metadata }] }`. The
card takes the name of the tool and its arguments from `metadata.toolName` and
`metadata.args`. The answer comes as `resume` with the next run. See `delete_file` in the
[demo agent](../example-server/demo-agent.ts).

### Something else than yes or no

From the `responseSchema` of the interrupt, the chat makes a choice (`enum`) or a text
field. It can ask for one value; for a form, bring your own component.

### Your own card

`renderInterrupt` replaces the card. Return `undefined` to keep the default:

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
  ) : undefined;

export function SupportScreen() {
  return (
    <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} chat={{ renderInterrupt }} />
  );
}
```

`answer` goes to the server as it is: `{ approved: true }` for an approval, else what the
tool's `resumeSchema` asks for. `cancel()` goes on without an answer. In a
[screen of your own](own-ui.md), `useInterrupts` has the same.

## The tool runs in the app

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

`title` and `details` are called while the arguments still arrive, so any of them can be
missing.

The answer passes through the model. A server must therefore never take it as proof that
the user agreed.

## Another question

`useHumanInTheLoop` is the same with your own component. The agent waits until it calls
`respond`:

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

- Several calls can wait at the same time. `respond` answers the call its card belongs to,
  and only the first answer counts.
- A request can end without an answer, when the user stops the run or the component that
  called the hook unmounts. The agent is then told that the user did not answer, not that
  they declined. Mount the hook where it outlives a pending request.
- A request that was open when the app was closed can still be answered, if the server
  stores the chat and the hook is mounted together with it. It is not asked again after the
  user has sent another message.
- A frontend tool of your own that does nothing but wait for the user can set
  `waitsForUser: true` to be started again in the same way. Others are not, because they may
  have done their work already.
