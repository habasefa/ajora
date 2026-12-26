import * as React from "react";
import { ToolCallStatus } from "../../core";
import {
  AjoraApprovalCard,
  type AjoraApprovalDetail,
  type AjoraApprovalState,
} from "../components/chat/AjoraApprovalCard";
import { readableDetails, readableName } from "../lib/readable";
import type { ReactHumanInTheLoop } from "../types";
import { useHumanInTheLoop } from "./use-human-in-the-loop";

export interface UseApprovalOptions<T extends Record<string, unknown>>
  extends Omit<ReactHumanInTheLoop<T>, "render"> {
  /** What the user is asked. Defaults to the name of the tool. */
  title?: string | ((args: Partial<T>) => string);
  /** Defaults to all arguments. While they arrive, some may be missing. */
  details?: (args: Partial<T>) => AjoraApprovalDetail[];
  approveLabel?: string;
  declineLabel?: string;
  /** For what cannot be undone, such as deleting. */
  isDestructive?: boolean;
}

/**
 * Lets the agent ask the user for permission, with a card in the chat. The
 * agent gets `{ approved: true }` or `{ approved: false }`.
 *
 * It only asks: a server must not take the agent's word that the user agreed.
 * For a tool on the server, use an approval there, which `AjoraChat` shows
 * without this hook.
 */
export function useApproval<
  T extends Record<string, unknown> = Record<string, unknown>,
>(options: UseApprovalOptions<T>): void {
  const { name, description, parameters, agentId, followUp } = options;
  const optionsRef = React.useRef(options);
  optionsRef.current = options;

  // One component for good: a new one each time would lose its place on screen.
  const [render] = React.useState(() => {
    const ApprovalRequest: ReactHumanInTheLoop<T>["render"] = (props) => {
      const { name, args, status, result, respond } = props;
      const { title, details, approveLabel, declineLabel, isDestructive } =
        optionsRef.current;
      return (
        <AjoraApprovalCard
          approveLabel={approveLabel}
          declineLabel={declineLabel}
          isDestructive={isDestructive}
          title={
            (typeof title === "function" ? title(args ?? {}) : title) ??
            readableName(name)
          }
          details={
            details ? details(args ?? {}) : readableDetails(args ?? {})
          }
          state={stateOf(status, result)}
          onApprove={() => void respond?.({ approved: true })}
          onDecline={() => void respond?.({ approved: false })}
        />
      );
    };
    return ApprovalRequest;
  });

  useHumanInTheLoop<T>({
    name,
    description,
    parameters,
    agentId,
    followUp,
    render,
  });
}

function stateOf(
  status: ToolCallStatus,
  result: string | undefined,
): AjoraApprovalState {
  if (status === ToolCallStatus.InProgress) return "preparing";
  if (status === ToolCallStatus.Executing) return "waiting";
  try {
    const { approved } = JSON.parse(result ?? "") as { approved?: unknown };
    if (typeof approved === "boolean") {
      return approved ? "approved" : "declined";
    }
  } catch {
    // What a request that was cancelled ends with is a sentence.
  }
  return "unanswered";
}
