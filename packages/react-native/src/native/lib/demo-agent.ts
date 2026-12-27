import { Observable } from "rxjs";
import {
  AbstractAgent,
  EventType,
  contentToText,
  type BaseEvent,
  type RunAgentInput,
} from "../../ag-ui";
import { randomUUID } from "../../shared";

const ANSWERS = [
  {
    title: "Show me formatting",
    text: "Answers can have **bold** and *italic* text, `code` and lists:\n\n1. First\n2. Second\n\n> And quotes.",
  },
  {
    title: "Give me a long answer",
    text: Array.from(
      { length: 8 },
      (_, index) =>
        `**Part ${index + 1}.** Scroll up while this is being written, or stop it with the button next to the text box.`,
    ).join("\n\n"),
  },
  {
    title: "How do I connect my own agent?",
    text: "Remove `demo` and set `url` to the address of your server. `@ajora/server` runs your agent there.",
  },
];

const PIECE_MS = 35;

/**
 * Answers on the phone, always the same way: no server, model or key. For the
 * `demo` prop of `Ajora`.
 */
export class DemoAgent extends AbstractAgent {
  private readonly pieceMs: number;
  private stop?: () => void;

  constructor({ pieceMs = PIECE_MS }: { pieceMs?: number } = {}) {
    super({ description: "Answers from a script" });
    this.pieceMs = pieceMs;
  }

  override clone(): DemoAgent {
    const cloned = super.clone() as DemoAgent;
    cloned.stop = undefined;
    return cloned;
  }

  override abortRun(): void {
    this.stop?.();
  }

  run(input: RunAgentInput): Observable<BaseEvent> {
    const { threadId, runId } = input;
    return new Observable<BaseEvent>((subscriber) => {
      const events = answer(input);
      let timer: ReturnType<typeof setTimeout>;
      const send = (event: object) => subscriber.next(event as BaseEvent);
      const finish = () => {
        clearTimeout(timer);
        send({ type: EventType.RUN_FINISHED, threadId, runId });
        subscriber.complete();
      };
      const sendNext = () => {
        const event = events.shift();
        if (!event) return finish();
        send(event);
        timer = setTimeout(sendNext, this.pieceMs);
      };
      this.stop = finish;
      send({ type: EventType.RUN_STARTED, threadId, runId });
      timer = setTimeout(sendNext, this.pieceMs * 10);
      return () => clearTimeout(timer);
    });
  }
}

function answer({ messages, tools }: RunAgentInput): object[] {
  const asked = messages
    .filter(({ role }) => role === "user")
    .map(({ content }) => contentToText(content as string));

  // The library asks for suggestions with a tool that takes them.
  if (tools.some(({ name }) => name === "ajoraSuggest")) {
    const suggestions = ANSWERS.filter(({ title }) => !asked.includes(title));
    const toolCallId = randomUUID();
    return [
      {
        type: EventType.TOOL_CALL_START,
        toolCallId,
        toolCallName: "ajoraSuggest",
      },
      {
        type: EventType.TOOL_CALL_ARGS,
        toolCallId,
        delta: JSON.stringify({
          suggestions: suggestions.map(({ title }) => ({
            title,
            message: title,
          })),
        }),
      },
      { type: EventType.TOOL_CALL_END, toolCallId },
    ];
  }

  const text =
    ANSWERS.find(({ title }) => title === asked.at(-1))?.text ??
    "This is the demo of Ajora: I answer from a script on your phone, so I can't help with that. Ask one of these:\n\n" +
      ANSWERS.map(({ title }) => `- ${title}`).join("\n");
  const messageId = randomUUID();
  return [
    { type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" },
    // Like a model, a few characters at a time.
    ...(text.match(/\s*\S{1,6}/g) ?? []).map((delta) => ({
      type: EventType.TEXT_MESSAGE_CONTENT,
      messageId,
      delta,
    })),
    { type: EventType.TEXT_MESSAGE_END, messageId },
  ];
}
