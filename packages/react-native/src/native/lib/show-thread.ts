import type { AbstractAgent } from "../../ag-ui";

const shownThreads = new WeakMap<AbstractAgent, string>();

/**
 * Points an agent at a thread. Agents outlive the screens that show them, so
 * the messages of the thread that was shown before are dropped. Messages that
 * an app gave to an agent before it was ever shown stay.
 */
export function showThread(agent: AbstractAgent, threadId: string): void {
  const earlier = shownThreads.get(agent);
  if (earlier !== undefined && earlier !== threadId && agent.threadId !== threadId) {
    agent.setMessages([]);
  }
  shownThreads.set(agent, threadId);
  agent.threadId = threadId;
}
