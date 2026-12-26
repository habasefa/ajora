/**
 * @vitest-environment jsdom
 */
import React from "react";
import { act, cleanup, render } from "@testing-library/react";
import { Observable, of, Subject } from "rxjs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AbstractAgent, type BaseEvent } from "../../../ag-ui";

const mocks = vi.hoisted(() => () =>
  import("../../components/chat/__tests__/native-mocks"),
);
vi.mock("react-native", async () => (await mocks()).reactNative);
vi.mock("@gorhom/bottom-sheet", async () => (await mocks()).bottomSheet);
vi.mock("react-native-reanimated", async () => (await mocks()).reanimated);
vi.mock("@react-native-vector-icons/ionicons/static", async () => (await mocks()).icon);
vi.mock("../../lib/optional-haptics", () => ({ haptics: undefined }));

import { AjoraProvider } from "../../providers/AjoraProvider";
import { useChat, type UseChatResult } from "../use-chat";

class ScriptedAgent extends AbstractAgent {
  script: (input: any) => Observable<BaseEvent> = () => new Subject();
  inputs: any[] = [];
  run(input: any) {
    this.inputs.push(input);
    return this.script(input);
  }
}
const event = (value: object) => value as BaseEvent;
const answering =
  (id: string, delta: string) =>
  ({ threadId, runId }: any) =>
    of(
      event({ type: "RUN_STARTED", threadId, runId }),
      event({ type: "TEXT_MESSAGE_START", messageId: id, role: "assistant" }),
      event({ type: "TEXT_MESSAGE_CONTENT", messageId: id, delta }),
      event({ type: "TEXT_MESSAGE_END", messageId: id }),
      event({ type: "RUN_FINISHED", threadId, runId }),
    );
const offline = () =>
  new Observable<BaseEvent>((subscriber) =>
    subscriber.error(new TypeError("Network request failed")),
  );

let agent: ScriptedAgent;
let chat: UseChatResult;
const texts = () => agent.messages.map(({ content }) => content);

function Screen({ threadId }: { threadId?: string }) {
  chat = useChat({ threadId });
  return null;
}
const ui = (threadId?: string) => (
  <AjoraProvider agents__unsafe_dev_only={{ default: agent }}>
    <Screen threadId={threadId} />
  </AjoraProvider>
);

beforeEach(() => {
  agent = new ScriptedAgent({ agentId: "default" });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("sends in its own thread, and answers", async () => {
  render(ui());
  agent.script = answering("a", "Hello");
  await act(() => chat.send("Hi"));
  expect(agent.inputs[0].threadId).toBe(chat.threadId);
  expect(texts()).toEqual(["Hi", "Hello"]);
  expect(chat.isRunning).toBe(false);
  expect(chat.error).toBeNull();
});

it("tries again without sending twice", async () => {
  render(ui("t"));
  agent.script = offline;
  await act(() => chat.send("Hi"));
  expect(chat.error?.kind).toBe("network");
  agent.script = answering("a", "Hello");
  await act(() => chat.retry());
  expect(chat.error).toBeNull();
  expect(texts()).toEqual(["Hi", "Hello"]);
});

it("keeps the earlier answer when there is no new one", async () => {
  render(ui("t"));
  agent.script = answering("a", "First");
  await act(() => chat.send("Hi"));
  agent.script = offline;
  await act(() => chat.regenerate());
  expect(texts()).toEqual(["Hi", "First"]);
  agent.script = answering("b", "Second");
  await act(() => chat.retry());
  expect(texts()).toEqual(["Hi", "Second"]);
});

it("stops, which is not an error", async () => {
  render(ui("t"));
  act(() => void chat.send("Hi"));
  await act(async () => {});
  expect(chat.isRunning).toBe(true);
  await act(async () => chat.stop());
  expect(chat.isRunning).toBe(false);
  expect(chat.error).toBeNull();
});

it("goes on once the agent has its answer", async () => {
  render(ui("t"));
  agent.script = ({ threadId, runId }) =>
    of(
      event({ type: "RUN_STARTED", threadId, runId }),
      event({
        type: "RUN_FINISHED",
        threadId,
        runId,
        outcome: {
          type: "interrupt",
          interrupts: [{ id: "i", reason: "input_required" }],
        },
      }),
    );
  await act(() => chat.send("Hi"));
  expect(chat.interrupts).toHaveLength(1);
  agent.script = answering("a", "Done");
  await act(async () => chat.answer("i", "yes"));
  expect(agent.inputs[1].resume).toEqual([
    { interruptId: "i", status: "resolved", payload: "yes" },
  ]);
  expect(texts()).toEqual(["Hi", "Done"]);
});

it("leaves messages and errors behind with their thread", async () => {
  const { rerender } = render(ui("t"));
  agent.script = offline;
  await act(() => chat.send("Hi"));
  await act(async () => rerender(ui("u")));
  expect(chat.error).toBeNull();
  expect(agent.threadId).toBe("u");
  expect(texts()).toEqual([]);
});
