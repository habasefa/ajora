import * as React from "react";
import { useInterrupts } from "../../hooks/use-interrupts";
import { useRenderToolCall } from "../../hooks/use-render-tool-call";
import type { AssistantMessage, Message, ToolMessage } from "../../../ag-ui";
import { useAjoraChatConfiguration } from "../../providers/AjoraChatConfigurationProvider";
import { ToolCallPlaceContext } from "./WildcardToolCallRender";

export type AjoraChatToolCallsViewProps = {
  message: AssistantMessage;
  messages?: Message[];
  /** Whether the agent is still working on this answer. */
  isRunning?: boolean;
};

/** Whether a message is nothing but the next line of the calls above it. */
const onlyCallsTools = (message: Message | undefined): boolean =>
  message?.role === "assistant" &&
  !!message.toolCalls?.length &&
  !message.content?.trim();

/** Agents write a message for each step, so one line of calls spans several. */
export function continuesBelow(
  messages: ReadonlyArray<Message>,
  { id }: AssistantMessage,
): boolean {
  let index = messages.findIndex((message) => message.id === id) + 1;
  if (index === 0) return false;
  while (messages[index]?.role === "tool") index++;
  return onlyCallsTools(messages[index]);
}

function continuesAbove(
  messages: ReadonlyArray<Message>,
  message: AssistantMessage,
): boolean {
  if (!onlyCallsTools(message)) return false;
  let index = messages.findIndex(({ id }) => id === message.id) - 1;
  while (messages[index]?.role === "tool") index--;
  const above = messages[index];
  return above?.role === "assistant" && !!above.toolCalls?.length;
}

export function AjoraChatToolCallsView({
  message,
  messages = [],
  isRunning = true,
}: AjoraChatToolCallsViewProps) {
  const renderToolCall = useRenderToolCall();
  const agentId = useAjoraChatConfiguration()?.agentId;
  const { interrupts } = useInterrupts({ agentId });

  const { toolCalls = [] } = message;
  if (toolCalls.length === 0) return null;

  const isContinued = continuesBelow(messages, message);
  const isContinuing = continuesAbove(messages, message);

  return (
    <React.Fragment>
      {toolCalls.map((toolCall, position) => {
        // The question below the answer stands for it.
        if (interrupts.some(({ toolCallId }) => toolCallId === toolCall.id)) {
          return null;
        }
        const toolMessage = messages.find(
          (m) => m.role === "tool" && m.toolCallId === toolCall.id,
        ) as ToolMessage | undefined;

        return (
          <ToolCallPlaceContext.Provider
            key={toolCall.id}
            value={{
              isRunning,
              hasPrevious: position > 0 || isContinuing,
              hasNext: position < toolCalls.length - 1 || isContinued,
            }}
          >
            {renderToolCall({ toolCall, toolMessage })}
          </ToolCallPlaceContext.Provider>
        );
      })}
    </React.Fragment>
  );
}

export default AjoraChatToolCallsView;
