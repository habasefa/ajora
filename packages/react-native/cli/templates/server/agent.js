import { AbstractAgent, EventType } from "@ag-ui/client";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { Observable } from "rxjs";

/**
 * Repeats what you write, to see that everything works. Replace it with your
 * own agent: any AG-UI agent, such as `HttpAgent` for one that runs elsewhere,
 * or `MastraAgent` from "@ajora/server/mastra" for a model with tools.
 */
export class EchoAgent extends AbstractAgent {
  run({ threadId, runId, messages }) {
    return new Observable((subscriber) => {
      const stopped = new AbortController();
      const answer = async () => {
        const messageId = randomUUID();
        const question = messages.findLast(({ role }) => role === "user");
        const text = `Your server works. You wrote: **${textOf(question)}**`;

        subscriber.next({ type: EventType.RUN_STARTED, threadId, runId });
        subscriber.next({
          type: EventType.TEXT_MESSAGE_START,
          messageId,
          role: "assistant",
        });
        for (const delta of text.match(/\s*\S+/g)) {
          await sleep(60, undefined, { signal: stopped.signal });
          subscriber.next({
            type: EventType.TEXT_MESSAGE_CONTENT,
            messageId,
            delta,
          });
        }
        subscriber.next({ type: EventType.TEXT_MESSAGE_END, messageId });
        subscriber.next({ type: EventType.RUN_FINISHED, threadId, runId });
        subscriber.complete();
      };
      answer().catch((error) => subscriber.error(error));
      return () => stopped.abort();
    });
  }
}

const textOf = (message) =>
  typeof message?.content === "string"
    ? message.content
    : (message?.content ?? [])
        .map((part) => (part.type === "text" ? part.text : ""))
        .join("");
