import { validate } from "../../core/schema";
import { ActivityMessage } from "../../ag-ui";
import { DEFAULT_AGENT_ID } from "../../shared";
import { useAjora } from "../providers/AjoraProvider";
import { useCallback, useMemo } from "react";
import { ReactActivityMessageRenderer } from "../types";
import { useAjoraChatConfiguration } from "../providers/AjoraChatConfigurationProvider";

export function useRenderActivityMessage() {
  const { ajora } = useAjora();
  const config = useAjoraChatConfiguration();
  const agentId = config?.agentId ?? DEFAULT_AGENT_ID;

  const renderers = ajora.renderActivityMessages;

  // Find the renderer for a given activity type
  const findRenderer = useCallback(
    (activityType: string): ReactActivityMessageRenderer<unknown> | null => {
      if (!renderers.length) {
        return null;
      }

      const matches = renderers.filter(
        (renderer) => renderer.activityType === activityType,
      );

      return (
        matches.find((candidate) => candidate.agentId === agentId) ??
        matches.find((candidate) => candidate.agentId === undefined) ??
        renderers.find((candidate) => candidate.activityType === "*") ??
        null
      );
    },
    [agentId, renderers],
  );

  const renderActivityMessage = useCallback(
    (message: ActivityMessage): React.ReactElement | null => {
      const renderer = findRenderer(message.activityType);

      if (!renderer) {
        return null;
      }

      const result = validate(renderer.content, message.content);
      if (result instanceof Promise || !result.success) {
        const reason =
          result instanceof Promise
            ? "its schema is asynchronous"
            : result.reason;
        console.warn(
          `Ajora: the card "${message.activityType}" is not shown: ${reason}`,
        );
        return null;
      }

      const Component = renderer.render;
      const agent = ajora.getAgent(agentId);

      return (
        <Component
          key={message.id}
          activityType={message.activityType}
          content={result.value}
          message={message}
          agent={agent}
        />
      );
    },
    [agentId, ajora, findRenderer],
  );

  return useMemo(
    () => ({ renderActivityMessage, findRenderer }),
    [renderActivityMessage, findRenderer],
  );
}
