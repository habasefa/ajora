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

  const Component = customMessageRenderers.find(({ render }) => render)?.render;
  if (!Component) return null;

  // Every message asks for its place, so each run is gone through only once.
  const runs = new Map<string | undefined, string[]>();
  const messagesOfRun = (runId: string | undefined, messageId: string) => {
    let ids = runs.get(runId);
    if (!ids?.includes(messageId)) {
      ids = (ajora.getAgent(agentId)?.messages ?? [])
        .map(({ id }) => id)
        .filter(
          (id) => ajora.getRunIdForMessage(agentId, threadId, id) === runId,
        );
      runs.set(runId, ids);
    }
    return ids;
  };

  return function ({ message, position }: UseRenderCustomMessagesParams) {
    const agent = ajora.getAgent(agentId);
    if (!agent) return null;
    const runId = ajora.getRunIdForMessage(agentId, threadId, message.id)!;
    const idsInRun = messagesOfRun(runId, message.id);
    return (
      <Component
        key={`${runId}-${message.id}-${position}`}
        message={message}
        position={position}
        runId={runId}
        messageIndex={agent.messages.findIndex(({ id }) => id === message.id)}
        messageIndexInRun={Math.max(idsInRun.indexOf(message.id), 0)}
        numberOfMessagesInRun={idsInRun.length}
        agentId={agentId}
        stateSnapshot={ajora.getStateByRun(agentId, threadId, runId)}
      />
    );
  };
}
