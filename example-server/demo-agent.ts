import {
  AbstractAgent,
  EventType,
  type BaseEvent,
  type Interrupt,
  type Message,
  type RunAgentInput,
} from "@ag-ui/client";
import {
  SOURCES_ACTIVITY,
  type RunBinding,
  type ServerAgent,
} from "@ajora/server";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { Observable } from "rxjs";

type Send = (event: { type: EventType } & Record<string, unknown>) => void;

interface Turn {
  input: RunAgentInput;
  send: Send;
  signal: AbortSignal;
  /** Between two pieces of text. */
  pace: number;
}

/**
 * What the user can write, and what the agent does then. The first script
 * whose words are in the message answers.
 */
const SCRIPTS: {
  words: RegExp;
  title: string;
  /** Returns what it wants to know from the user before it goes on. */
  play: (turn: Turn) => Promise<Interrupt[] | void>;
}[] = [
  {
    words: /\blong\b/i,
    title: "Give me a long answer",
    play: (turn) => say(turn, LONG),
  },
  {
    words: /\bthink\b/i,
    title: "Think before you answer",
    play: async (turn) => {
      await reason(
        turn,
        "The user wants to see reasoning. I weigh two options, then pick the shorter one.",
      );
      await say(
        turn,
        "I thought about it first. Open the line above to see how.",
      );
    },
  },
  {
    words: /\bweather\b/i,
    title: "Look up the weather",
    play: async (turn) => {
      await useTool(
        turn,
        "get_weather",
        { city: "Lisbon" },
        JSON.stringify({ city: "Lisbon", celsius: 21, sky: "Clear" }),
      );
      await say(
        turn,
        "It is **21 °C** and clear in Lisbon, with a light wind from the sea. Good weather for the walk through Alfama.",
      );
    },
  },
  {
    words: /\b(research|look)\b/i,
    title: "Research something",
    play: async (turn) => {
      await useTool(turn, "search_web", { query: "coffee" }, "3 results");
      await useTool(turn, "read_page", { page: 1 }, "Coffee is from Ethiopia.");
      await useTool(turn, "read_page", { page: 2 }, "Error: No such page");
      await say(
        turn,
        "Coffee comes from Ethiopia. From there it reached Yemen, and then the rest of the world. One of the pages could not be read.",
      );
      turn.send({
        type: EventType.ACTIVITY_SNAPSHOT,
        messageId: randomUUID(),
        activityType: SOURCES_ACTIVITY,
        content: {
          sources: [
            {
              title: "Coffee",
              url: "https://en.wikipedia.org/wiki/Coffee",
            },
            {
              title: "Coffee production in Ethiopia",
              url: "https://en.wikipedia.org/wiki/Coffee_production_in_Ethiopia",
            },
          ],
        },
      });
    },
  },
  {
    words: /\bdelete\b/i,
    title: "Delete a file",
    play: async (turn) => {
      await say(turn, "I found the file.");
      const args = { path: "notes/old.txt", size: "12 KB" };
      const toolCallId = callTool(turn, "delete_file", args);
      return [
        {
          // Its answer then says which call it is for.
          id: toolCallId,
          reason: "tool_approval",
          toolCallId,
          metadata: { toolName: "delete_file", args },
        },
      ];
    },
  },
  {
    words: /\bchoose\b/i,
    title: "Let me choose",
    play: async () => [
      {
        id: randomUUID(),
        reason: "input_required",
        message: "Which size would you like?",
        responseSchema: {
          type: "object",
          properties: {
            size: { type: "string", enum: ["Small", "Medium", "Large"] },
          },
          required: ["size"],
        },
      },
    ],
  },
  {
    words: /\bformat/i,
    title: "Show me formatting",
    play: (turn) => say(turn, FORMATTED),
  },
  {
    words: /\bfail\b/i,
    title: "Fail before you answer",
    play: async () => {
      throw new Error("The demo agent failed on purpose.");
    },
  },
  {
    words: /\bbreak\b/i,
    title: "Break halfway",
    play: async (turn) => {
      await say(
        turn,
        "Start at the market by the river. For the break at noon, there is a small",
      );
      throw new Error("The demo agent broke on purpose.");
    },
  },
  {
    words: /\bweekend\b/i,
    title: "Plan a weekend in Lisbon",
    play: (turn) => say(turn, WEEKEND),
  },
  {
    words: /\binterest\b/i,
    title: "Explain compound interest",
    play: (turn) => say(turn, INTEREST),
  },
];

/**
 * Answers without a model or a key, always the same way. Good for trying the
 * app and for testing what is hard to get from a real model on purpose: slow
 * answers, tool calls, reasoning and failures.
 *
 * It calls a tool of the app when the message has the tool's name in it.
 */
export class DemoAgent extends AbstractAgent implements ServerAgent {
  private readonly pace: number;
  private signal = new AbortController().signal;

  constructor({ pace = 40 }: { pace?: number } = {}) {
    super({ description: "Answers from a script" });
    this.pace = pace;
  }

  bindRun({ signal }: RunBinding): void {
    this.signal = signal;
  }

  override clone(): DemoAgent {
    return new DemoAgent({ pace: this.pace });
  }

  run(input: RunAgentInput): Observable<BaseEvent> {
    const { threadId, runId } = input;
    const { pace, signal } = this;
    return new Observable((subscriber) => {
      const send: Send = (event) => subscriber.next(event as BaseEvent);
      send({ type: EventType.RUN_STARTED, threadId, runId });
      answer({ input, send, signal, pace }).then(
        (interrupts) => {
          send({
            type: EventType.RUN_FINISHED,
            threadId,
            runId,
            ...(interrupts && { outcome: { type: "interrupt", interrupts } }),
          });
          subscriber.complete();
        },
        // A stopped answer is not a failure; the server ends the run itself.
        (error) =>
          signal.aborted ? subscriber.complete() : subscriber.error(error),
      );
    });
  }
}

async function answer(turn: Turn): Promise<Interrupt[] | void> {
  const { messages, tools } = turn.input;
  if (tools.some(({ name }) => name === "ajoraSuggest")) return suggest(turn);

  if (turn.input.resume?.length) return goOn(turn, turn.input.resume);

  const last = messages.at(-1);
  if (last?.role === "tool") {
    return say(turn, `The app answered: ${textOf(last)}`);
  }
  const text = last ? textOf(last) : "";
  const tool = tools.find(({ name }) => text.includes(name));
  if (tool) {
    callTool(turn, tool.name, {});
    return;
  }
  const photos = last ? imagesOf(last) : 0;
  if (photos > 0) {
    return say(
      turn,
      `I got ${photos === 1 ? "your photo" : `${photos} photos`}.`,
    );
  }
  const script = SCRIPTS.find(({ words }) => words.test(text));
  if (script) return script.play(turn);
  await say(
    turn,
    `You said: "${text}". I answer from a script. Try one of these:\n\n` +
      SCRIPTS.map(({ title }) => `- ${title}`).join("\n"),
  );
}

async function say({ send, signal, pace }: Turn, text: string): Promise<void> {
  const messageId = randomUUID();
  send({ type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" });
  // Like a model, a few characters at a time.
  for (const delta of text.match(/\s*\S{1,6}/g) ?? []) {
    send({ type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta });
    await sleep(pace, undefined, { signal });
  }
  send({ type: EventType.TEXT_MESSAGE_END, messageId });
}

async function reason(
  { send, signal, pace }: Turn,
  text: string,
): Promise<void> {
  const messageId = randomUUID();
  send({ type: EventType.REASONING_START, messageId });
  send({
    type: EventType.REASONING_MESSAGE_START,
    messageId,
    role: "reasoning",
  });
  for (const delta of text.match(/\s*\S+/g) ?? []) {
    send({ type: EventType.REASONING_MESSAGE_CONTENT, messageId, delta });
    await sleep(pace * 2, undefined, { signal });
  }
  send({ type: EventType.REASONING_MESSAGE_END, messageId });
  send({ type: EventType.REASONING_END, messageId });
}

/** After the user answered. */
async function goOn(
  turn: Turn,
  resume: NonNullable<RunAgentInput["resume"]>,
): Promise<void> {
  const { interruptId, status, payload } = resume[0];
  const answer = payload as { approved?: boolean; size?: string } | undefined;
  if (typeof answer?.approved === "boolean") {
    sendResult(
      turn,
      interruptId,
      answer.approved ? "Deleted" : "The user declined.",
    );
  }
  await say(
    turn,
    status === "cancelled"
      ? "All right, I leave it."
      : answer?.size
        ? `One ${answer.size.toLowerCase()} it is.`
        : answer?.approved
          ? "The file is gone."
          : "I kept the file.",
  );
}

async function useTool(
  turn: Turn,
  name: string,
  args: object,
  result: string,
): Promise<void> {
  const toolCallId = callTool(turn, name, args);
  await sleep(turn.pace * 20, undefined, { signal: turn.signal });
  sendResult(turn, toolCallId, result);
}

function sendResult({ send }: Turn, toolCallId: string, content: string): void {
  send({
    type: EventType.TOOL_CALL_RESULT,
    toolCallId,
    messageId: randomUUID(),
    role: "tool",
    content,
  });
}

function callTool({ send }: Turn, toolCallName: string, args: object): string {
  const toolCallId = randomUUID();
  send({
    type: EventType.TOOL_CALL_START,
    toolCallId,
    toolCallName,
    parentMessageId: randomUUID(),
  });
  send({
    type: EventType.TOOL_CALL_ARGS,
    toolCallId,
    delta: JSON.stringify(args),
  });
  send({ type: EventType.TOOL_CALL_END, toolCallId });
  return toolCallId;
}

/** The library asks for suggestions with a tool that takes them. */
async function suggest(turn: Turn): Promise<void> {
  // The request itself is the last message.
  const asked = turn.input.messages.slice(0, -1).map(textOf);
  const suggestions = SCRIPTS.map(({ title }) => ({ title, message: title }))
    .filter(({ message }) => !asked.includes(message))
    .slice(0, 3);
  callTool(turn, "ajoraSuggest", { suggestions });
}

type Part = { type: string; text?: string };

const partsOf = ({ content }: Message): Part[] =>
  Array.isArray(content)
    ? (content as Part[])
    : [{ type: "text", text: String(content ?? "") }];

const textOf = (message: Message) =>
  partsOf(message)
    .map(({ text }) => text ?? "")
    .join("");
const imagesOf = (message: Message) =>
  partsOf(message).filter(({ type }) => type === "image").length;

const FORMATTED = `## Formatting

Some **bold**, some *italic* and \`code\`.

1. First
2. Second

| City | °C |
| --- | --- |
| Addis Ababa | 21 |
| Oslo | 3 |

\`\`\`ts
const answer = 42;
\`\`\`
`;

const WEEKEND = `Two days are enough for the old town and the river.

### Saturday
- **Morning:** Alfama on foot, before it gets warm
- **Afternoon:** the castle, then coffee by the river

### Sunday
- **Morning:** tram to Belém
- **Afternoon:** the tile museum

| Getting around | Good for |
| --- | --- |
| On foot | Alfama, Baixa |
| Tram | Belém, the hills |
| Train | A trip to Sintra |

Shall I look up the weather?
`;

const INTEREST = `Interest is paid on the interest of the years before, so the amount grows faster every year:

$$A = P (1 + r)^t$$

Here *P* is what you start with, *r* the rate and *t* the years.

\`\`\`ts
const grow = (start: number, rate: number, years: number) =>
  start * (1 + rate) ** years;

grow(1000, 0.05, 10); // 1628.89
\`\`\`

| Years | At 5 % |
| --- | --- |
| 10 | 1,629 |
| 20 | 2,653 |
| 30 | 4,322 |
`;

const LONG = Array.from(
  { length: 12 },
  (_, index) =>
    `**Part ${index + 1}.** A long answer shows whether the list follows the text, whether you can scroll up while it is being written, and what happens when you stop it or lose the connection.`,
).join("\n\n");
