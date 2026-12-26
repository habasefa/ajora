import { useMemo } from "react";
import { ReactCustomMessageRendererPosition } from "../types/react-custom-message-renderer";
import { Message } from "../../ag-ui";
import type { AjoraCoreReact } from "../lib/react-core";
import { useAjora } from "../providers/AjoraProvider";
import { useAjoraChatConfiguration } from "../providers/AjoraChatConfigurationProvider";

interface UseRenderCustomMessagesParams {
  message: Message;
  position: ReactCustomMessageRendererPosition;
}

/** Null when the app has no such renderers. */
export function useRenderCustomMessages() {
  const { ajora } = useAjora();
  const config = useAjoraChatConfiguration();
  const agentId = config?.agentId;
  const threadId = config?.threadId;
  const renderers = ajora.renderCustomMessages;
  // Renderers get to know how many messages their run has.
  const messageCount =
    agentId && renderers.length > 0
      ? ajora.getAgent(agentId)?.messages.length
      : 0;

  return useMemo(
    () =>
      agentId && threadId
        ? createRenderer(ajora, renderers, agentId, threadId)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ajora, renderers, agentId, threadId, messageCount],
  );
}

function createRenderer(
  ajora: AjoraCoreReact,
  renderers: AjoraCoreReact["renderCustomMessages"],
  agentId: string,
  threadId: string,
) {
  const customMessageRenderers = renderers
    .filter(
      (renderer) =>
        renderer.agentId === undefined || renderer.agentId === agentId,
    )
    .sort((a, b) => {
      const aHasAgent = a.agentId !== undefined;
      const bHasAgent = b.agentId !== undefined;
      if (aHasAgent === bHasAgent) return 0;
      return aHasAgent ? -1 : 1;
    });

  if (customMessageRenderers.length === 0) return null;

  return function (params: UseRenderCustomMessagesParams) {
    const { message, position } = params;
    const runId = ajora.getRunIdForMessage(agentId, threadId, message.id)!;
    const agent = ajora.getAgent(agentId);
    if (!agent) {
      return null;
    }

    const messagesIdsInRun = agent.messages
      .filter(
        (msg) => ajora.getRunIdForMessage(agentId, threadId, msg.id) === runId,
      )
      .map((msg) => msg.id);

    const messageIndex =
      agent.messages.findIndex((msg) => msg.id === message.id) ?? 0;
    const messageIndexInRun = Math.max(messagesIdsInRun.indexOf(message.id), 0);
    const numberOfMessagesInRun = messagesIdsInRun.length;
    const stateSnapshot = ajora.getStateByRun(agentId, threadId, runId);

    let result = null;
    for (const renderer of customMessageRenderers) {
      if (!renderer.render) {
        continue;
      }
      const Component = renderer.render;
      result = (
        <Component
          key={`${runId}-${message.id}-${position}`}
          message={message}
          position={position}
          runId={runId}
          messageIndex={messageIndex}
          messageIndexInRun={messageIndexInRun}
          numberOfMessagesInRun={numberOfMessagesInRun}
          agentId={agentId}
          stateSnapshot={stateSnapshot}
        />
      );
      if (result) {
        break;
      }
    }
    return result;
  };
}
