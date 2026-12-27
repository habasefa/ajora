import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Message, ResumeEntry, UserMessage } from "../../ag-ui";
import { toRunError } from "../../core";
import { AjoraError, DEFAULT_AGENT_ID, randomUUID } from "../../shared";
import { computeRegenerateSlice } from "../lib/regenerate-slice";
import { showThread } from "../lib/show-thread";
import { useAjora } from "../providers/AjoraProvider";
import { useAgent } from "./use-agent";
import { useAgentMessages } from "./use-agent-messages";
import { useAgentInterrupts, type AjoraInterrupts } from "./use-interrupts";

export interface UseChatOptions {
  agentId?: string;
  /** The conversation. Without it, a new one starts. */
  threadId?: string;
  modelId?: string;
}

export interface UseChatResult extends AjoraInterrupts {
  threadId: string;
  /** For showing: text appears at an even pace while an answer arrives. */
  messages: Message[];
  /** Whether an answer to `send`, `regenerate`, `retry` or `answer` is due. */
  isRunning: boolean;
  /** Why the last answer is missing or incomplete. */
  error: AjoraError | null;
  /** Sends a message. Resolves when the answer is complete, and never rejects. */
  send: (content: UserMessage["content"]) => Promise<void>;
  stop: () => void;
  /** Asks for another answer in place of this one, or of the last one. */
  regenerate: (messageId?: string) => Promise<void>;
  /** Does what failed again. */
  retry: () => Promise<void>;
}

/**
 * A conversation with an agent, for a screen that you draw yourself.
 *
 * It does not load earlier messages: add `useHistory` with the same `agentId`
 * and `threadId` for that. `AjoraChat` has all this built in, so do not use
 * both for one agent at the same time.
 */
export function useChat({
  agentId = DEFAULT_AGENT_ID,
  threadId: givenThreadId,
  modelId,
}: UseChatOptions = {}): UseChatResult {
  const { ajora } = useAjora();
  const { agent } = useAgent({ agentId, updates: [] });
  const messages = useAgentMessages({ agentId });
  const [ownThreadId] = useState(() => randomUUID());
  const threadId = givenThreadId ?? ownThreadId;

  const [error, setError] = useState<AjoraError | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  // The one whose end counts. Stopping, or leaving the thread, clears it.
  const currentRun = useRef<object | null>(null);
  const lastAction = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    showThread(agent, threadId);
    // An answer may still be on its way, for example after the app was closed.
    // Most threads have none, and `onError` of the provider has what fails.
    ajora.connectAgent({ agent }).catch(() => {});
    return () => {
      currentRun.current = null;
      lastAction.current = null;
      setIsRunning(false);
      setError(null);
      void agent.detachActiveRun?.().catch(() => {});
    };
  }, [agent, ajora, threadId]);

  const run = useCallback(
    async ({
      resume,
      onNotStarted,
    }: { resume?: ResumeEntry[]; onNotStarted?: () => void } = {}) => {
      const thisRun = {};
      currentRun.current = thisRun;
      setError(null);
      setIsRunning(true);
      let hasStarted = false;
      // A server that fails partway ends the stream normally.
      let runError: AjoraError | undefined;
      const { unsubscribe } = agent.subscribe({
        onRunStartedEvent: () => {
          hasStarted = true;
        },
        onRunErrorEvent: ({ event }) => {
          runError = toRunError(event);
        },
      });
      try {
        await ajora.runAgent({ agent, modelId, resume });
        if (runError) throw runError;
      } catch (cause) {
        const failure = AjoraError.from(cause);
        if (currentRun.current === thisRun && failure.kind !== "aborted") {
          if (!hasStarted) onNotStarted?.();
          setError(failure);
        }
      } finally {
        unsubscribe();
        if (currentRun.current === thisRun) {
          currentRun.current = null;
          setIsRunning(false);
        }
      }
    },
    [agent, ajora, modelId],
  );

  const send = useCallback(
    (content: UserMessage["content"]) => {
      agent.addMessage({ id: randomUUID(), role: "user", content });
      lastAction.current = () => run();
      return run();
    },
    [agent, run],
  );

  const regenerate = useCallback(
    async (messageId?: string) => {
      const id =
        messageId ??
        [...agent.messages].reverse().find(({ role }) => role === "assistant")
          ?.id;
      const slice = id && computeRegenerateSlice(agent.messages, id);
      if (!slice) return;
      const earlier = [...agent.messages];
      lastAction.current = () => regenerate(id);
      agent.setMessages(slice.messagesToKeep);
      // The server still has the earlier answer too.
      await run({ onNotStarted: () => agent.setMessages(earlier) });
    },
    [agent, run],
  );

  const retry = useCallback(async () => {
    await lastAction.current?.();
  }, []);

  const stop = useCallback(() => {
    if (!currentRun.current) return;
    currentRun.current = null;
    setIsRunning(false);
    ajora.stopAgent({ agent });
  }, [agent, ajora]);

  const resume = useCallback(
    (answers: ResumeEntry[]) => {
      // The questions are open again when it fails: answering is the retry.
      lastAction.current = null;
      return run({ resume: answers });
    },
    [run],
  );
  const interrupts = useAgentInterrupts(agentId, resume);

  return useMemo(
    () => ({
      threadId,
      messages,
      isRunning,
      error,
      send,
      stop,
      regenerate,
      retry,
      ...interrupts,
    }),
    [
      threadId,
      messages,
      isRunning,
      error,
      send,
      stop,
      regenerate,
      retry,
      interrupts,
    ],
  );
}
