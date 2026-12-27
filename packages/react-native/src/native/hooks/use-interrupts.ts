import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { Interrupt, ResumeEntry } from "../../ag-ui";
import { useAjora } from "../providers/AjoraProvider";
import { agentStoreOf } from "../lib/agent-store";
import { useAgent, UseAgentUpdate } from "./use-agent";

export interface AjoraInterrupts {
  /** What the agent waits for, oldest first. */
  interrupts: Interrupt[];
  /** The agent goes on once every interrupt has an answer. */
  answer: (interruptId: string, payload: unknown) => void;
  /** The user does not want to answer. */
  cancel: (interruptId: string) => void;
  /** Answered already, but not yet received by the agent. */
  isAnswered: (interruptId: string) => boolean;
}

/** `AjoraChat` shares its own with everything inside. */
export const InterruptsContext = createContext<AjoraInterrupts | null>(null);

const UPDATES = [UseAgentUpdate.OnInterruptsChanged];

/** @param resume Starts the run with the answers. */
export function useAgentInterrupts(
  agentId: string | undefined,
  resume: (answers: ResumeEntry[]) => Promise<unknown>,
): AjoraInterrupts {
  const { agent } = useAgent({ agentId, updates: UPDATES });
  const interrupts = agentStoreOf(agent).getInterrupts();
  const [answers, setAnswers] = useState<readonly ResumeEntry[]>([]);

  const add = useCallback(
    (entry: ResumeEntry) => {
      const open = agent.pendingInterrupts.map(({ id }) => id);
      if (!open.includes(entry.interruptId)) return;
      const next = [
        ...answers.filter(
          ({ interruptId }) =>
            interruptId !== entry.interruptId && open.includes(interruptId),
        ),
        entry,
      ];
      setAnswers(next);
      if (next.length < open.length) return;
      // If the agent did not get them, the user is asked again.
      void resume(next).finally(() => setAnswers([]));
    },
    [agent, answers, resume],
  );

  return useMemo(
    () => ({
      interrupts,
      answer: (interruptId, payload) =>
        add({ interruptId, status: "resolved", payload }),
      cancel: (interruptId) => add({ interruptId, status: "cancelled" }),
      isAnswered: (id) => answers.some(({ interruptId }) => interruptId === id),
    }),
    [add, answers, interrupts],
  );
}

/**
 * What the agent asks before it goes on, such as whether it may use a tool.
 * `AjoraChat` shows it already; use this for a screen of your own.
 */
export function useInterrupts({
  agentId,
}: { agentId?: string } = {}): AjoraInterrupts {
  const { ajora } = useAjora();
  const shared = useContext(InterruptsContext);
  const { agent } = useAgent({ agentId, updates: [] });
  const resume = useCallback(
    (answers: ResumeEntry[]) =>
      ajora.runAgent({ agent, resume: answers }).catch(() => {
        // `onError` of the provider has it.
      }),
    [agent, ajora],
  );
  const own = useAgentInterrupts(agentId, resume);
  return shared ?? own;
}
