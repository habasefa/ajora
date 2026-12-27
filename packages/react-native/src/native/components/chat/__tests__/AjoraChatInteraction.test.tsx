/**
 * @vitest-environment jsdom
 */
import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Observable, of, Subject } from "rxjs";
import { afterEach, beforeEach, expect, it, describe, vi } from "vitest";
import { z } from "zod";
import { AbstractAgent, type BaseEvent } from "../../../../ag-ui";

vi.mock("react-native", async () => (await import("./native-mocks")).reactNative);
vi.mock("@shopify/flash-list", async () => (await import("./native-mocks")).flashList);
vi.mock("@gorhom/bottom-sheet", async () => (await import("./native-mocks")).bottomSheet);
vi.mock("react-native-reanimated", async () => (await import("./native-mocks")).reanimated);
vi.mock("react-native-keyboard-controller", async () => (await import("./native-mocks")).keyboardController);
vi.mock("react-native-gesture-handler", async () => (await import("./native-mocks")).gestureHandler);
vi.mock("react-native-safe-area-context", async () => (await import("./native-mocks")).safeArea);
vi.mock("react-native-controlled-mentions", async () => (await import("./native-mocks")).mentions);
vi.mock("@react-native-vector-icons/ionicons/static", async () => (await import("./native-mocks")).icon);
vi.mock("react-native-lightbox-v2", () => ({ default: ({ children }: any) => children }));
vi.mock("../../../lib/optional-haptics", () => ({ haptics: undefined }));
vi.mock("expo-clipboard", () => ({ setStringAsync: vi.fn() }));
vi.mock("../../../lib/fileSystem", () => ({ handleAttachmentSelection: vi.fn() }));
vi.mock("../AjoraChatEmptyState", () => ({ default: () => null }));
vi.mock("../AjoraChatThinkingIndicator", () => ({ default: () => null }));
vi.mock("../../../../markdown/RichText", () => ({
  default: ({ text }: any) => <span>{text}</span>,
}));

import { AjoraProvider } from "../../../providers/AjoraProvider";
import { useApproval } from "../../../hooks/use-approval";
import { WildcardToolCallRender } from "../WildcardToolCallRender";
import { AjoraChat, type AjoraChatProps } from "../AjoraChat";

type Script = (input: any) => Observable<BaseEvent>;

class ScriptedAgent extends AbstractAgent {
  script: Script = () => new Subject<BaseEvent>();
  inputs: any[] = [];
  run(input: any) {
    this.inputs.push(input);
    return this.script(input);
  }
}

const started = ({ threadId, runId }: any) =>
  ({ type: "RUN_STARTED", threadId, runId }) as BaseEvent;
const finished = ({ threadId, runId }: any, interrupts?: object[]) =>
  ({
    type: "RUN_FINISHED",
    threadId,
    runId,
    ...(interrupts && { outcome: { type: "interrupt", interrupts } }),
  }) as unknown as BaseEvent;
const says = (id: string, delta: string) =>
  [
    { type: "TEXT_MESSAGE_START", messageId: id, role: "assistant" },
    { type: "TEXT_MESSAGE_CONTENT", messageId: id, delta },
    { type: "TEXT_MESSAGE_END", messageId: id },
  ] as unknown as BaseEvent[];
const calls = (toolCallId: string, toolCallName: string, args: object) =>
  [
    { type: "TOOL_CALL_START", toolCallId, toolCallName, parentMessageId: "m" },
    { type: "TOOL_CALL_ARGS", toolCallId, delta: JSON.stringify(args) },
    { type: "TOOL_CALL_END", toolCallId },
  ] as unknown as BaseEvent[];
const offline: Script = () =>
  new Observable((subscriber) =>
    subscriber.error(new TypeError("Network request failed")),
  );

let agent: ScriptedAgent;

async function renderChat(props: AjoraChatProps = {}, children?: React.ReactNode) {
  render(
    <AjoraProvider
      agents__unsafe_dev_only={{ default: agent }}
      renderToolCalls={[WildcardToolCallRender]}
    >
      {children}
      <AjoraChat agentId="default" threadId="t" {...props} />
    </AjoraProvider>,
  );
  await act(async () => {});
}
const input = () => screen.getByTestId("ajora-chat-input-text-input") as any;
const press = (label: string) =>
  act(async () => {
    fireEvent.click(screen.getByLabelText(label));
  });
const pressText = (text: string) =>
  act(async () => {
    fireEvent.click(screen.getByText(text));
  });
const send = async (text: string) => {
  fireEvent.change(input(), { target: { value: text } });
  await press("Send message");
};
const texts = (messages: any[]) =>
  messages.map(({ role, content }) => `${role}: ${content}`);

beforeEach(() => {
  agent = new ScriptedAgent({ agentId: "default", threadId: "t" });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("an agent that waits for the user", () => {
  const approval = {
    id: "i",
    reason: "tool_approval",
    toolCallId: "call",
    metadata: { toolName: "delete_file", args: { path: "a.txt" } },
  };
  const ask =
    (...interrupts: object[]): Script =>
    (run) =>
      of(
        started(run),
        ...calls("call", "delete_file", { path: "a.txt" }),
        finished(run, interrupts),
      );

  it("goes on once the user approves", async () => {
    agent.script = ask(approval);
    await renderChat();
    await send("Clean up");
    screen.getByText("a.txt");
    // The question stands for the call.
    expect(screen.queryByLabelText("Delete file, Running")).toBeNull();

    agent.script = (run) => of(started(run), ...says("a", "Gone"), finished(run));
    await pressText("Approve");
    expect(agent.inputs[1].resume).toEqual([
      { interruptId: "i", status: "resolved", payload: { approved: true } },
    ]);
    expect(screen.queryByText("Approve")).toBeNull();
    screen.getByText("Gone");
  });

  it("calls the tool by the name that the app gave it", async () => {
    agent.script = ask(approval);
    await renderChat({ labels: { toolNames: { delete_file: "Delete the file" } } });
    await send("Clean up");
    screen.getByText("Allow “Delete the file”?");
  });

  it("asks again when the answer did not arrive", async () => {
    agent.script = ask(approval);
    await renderChat();
    await send("Clean up");
    agent.script = offline;
    await pressText("Decline");
    // Answering is the retry.
    expect(screen.queryByText("Try again")).toBeNull();

    agent.script = (run) => of(started(run), finished(run));
    await pressText("Decline");
    expect(agent.inputs.at(-1).resume[0].payload).toEqual({ approved: false });
  });

  it("waits until all questions are answered", async () => {
    agent.script = ask(approval, {
      id: "j",
      reason: "input_required",
      message: "Which colour?",
      responseSchema: {
        type: "object",
        properties: { colour: { type: "string", enum: ["Red", "Blue"] } },
      },
    });
    await renderChat();
    await send("Paint");
    await pressText("Blue");
    expect(agent.inputs).toHaveLength(1);
    await pressText("Approve");
    expect(agent.inputs[1].resume).toEqual([
      { interruptId: "j", status: "resolved", payload: { colour: "Blue" } },
      { interruptId: "i", status: "resolved", payload: { approved: true } },
    ]);
  });

  it("lets the app draw the question itself", async () => {
    agent.script = ask(approval);
    await renderChat({
      renderInterrupt: ({ toolName, answer }) => (
        <button onClick={() => answer("ok")}>{`Own ${toolName}`}</button>
      ),
    });
    await send("Clean up");
    await pressText("Own delete_file");
    expect(agent.inputs[1].resume[0].payload).toBe("ok");
  });

  it("shows the tool as not run when the user goes on instead", async () => {
    agent.script = ask(approval);
    await renderChat();
    await send("Clean up");
    agent.script = (run) => of(started(run), ...says("a", "Fine"), finished(run));
    await send("Never mind");
    expect(screen.queryByText("Approve")).toBeNull();
    screen.getByLabelText("Delete file, Failed");
  });
});

it("asks for the approval of a tool of the app", async () => {
  const Tools = () => {
    useApproval({
      name: "confirm_order",
      description: "Asks the user to confirm an order",
      parameters: z.object({ total: z.string() }),
      title: ({ total }) => `Order for ${total}?`,
    });
    return null;
  };
  agent.script = (run) =>
    of(
      started(run),
      ...calls("call", "confirm_order", { total: "12 €" }),
      finished(run),
    );
  await renderChat({}, <Tools />);
  await send("Order");
  screen.getByText("Order for 12 €?");
  agent.script = (run) => of(started(run), ...says("a", "Ordered"), finished(run));
  await pressText("Approve");
  screen.getByText("Approved");
  const result = agent.inputs[1].messages.find((m: any) => m.role === "tool");
  expect(JSON.parse(result.content)).toEqual({ approved: true });
});

describe("a message sent while an answer arrives", () => {
  let runs: Subject<BaseEvent>[];
  beforeEach(() => {
    runs = [];
    agent.script = (run) => {
      const events = new Subject<BaseEvent>();
      runs.push(events);
      return new Observable((subscriber) => {
        subscriber.next(started(run));
        return events.subscribe(subscriber);
      });
    };
  });
  const finish = (index: number) =>
    act(async () => {
      says(`a${index}`, "Yes").forEach((event) => runs[index]!.next(event));
      runs[index]!.next(finished(agent.inputs[index]));
      runs[index]!.complete();
    });

  it("waits, one after the other", async () => {
    await renderChat();
    await send("One");
    await send("Two");
    await send("Three");
    expect(agent.inputs).toHaveLength(1);
    screen.getByLabelText("Next: Two");
    await finish(0);
    expect(agent.inputs).toHaveLength(2);
    expect(agent.inputs[1].messages.at(-1).content).toBe("Two");
    screen.getByLabelText("Next: Three");
    await finish(1);
    expect(agent.inputs[2].messages.at(-1).content).toBe("Three");
  });

  it("can be changed or removed", async () => {
    await renderChat();
    await send("One");
    await send("Two");
    await press("Edit queued message");
    expect(input().value).toBe("Two");
    await press("Send message");
    await press("Remove queued message");
    await finish(0);
    expect(agent.inputs).toHaveLength(1);
  });

  it("returns to the composer when the answer is stopped", async () => {
    await renderChat();
    await send("One");
    await send("Two");
    await press("Stop answering");
    expect(input().value).toBe("Two");
  });

  it("returns to the composer when the answer fails", async () => {
    await renderChat();
    await send("One");
    await send("Two");
    await send("Three");
    await act(async () => runs[0]!.error(new Error("broken")));
    expect(input().value).toBe("Two\n\nThree");
    expect(agent.inputs).toHaveLength(1);
  });
});

describe("editing a message", () => {
  const photo = {
    type: "image",
    source: { type: "url", value: "https://example.com/a.jpg" },
  };
  beforeEach(() => {
    agent.setMessages([
      { id: "q1", role: "user", content: "One" },
      { id: "a1", role: "assistant", content: "First" },
      {
        id: "q2",
        role: "user",
        content: [{ type: "text", text: "Twoo" }, photo] as any,
      },
      { id: "a2", role: "assistant", content: "Second" },
    ]);
  });
  const edit = async (text: string) => {
    await act(async () => {
      fireEvent.contextMenu(screen.getByText(text));
    });
    await pressText("Edit");
  };

  it("asks it again in place of the old one, with its photo", async () => {
    await renderChat();
    fireEvent.change(input(), { target: { value: "My draft" } });
    await edit("Twoo");
    expect(input().value).toBe("Twoo");
    agent.script = (run) => of(started(run), ...says("a3", "New"), finished(run));
    await send("Two");
    const { messages } = agent.inputs[0];
    expect(messages.map(({ id }: any) => id)).toEqual(["q1", "a1", "q2"]);
    expect(messages[2].content).toEqual([{ type: "text", text: "Two" }, photo]);
    expect(texts(agent.messages).at(-1)).toBe("assistant: New");
    expect(input().value).toBe("My draft");
  });

  it("brings the old one back when the server is not reached", async () => {
    await renderChat();
    await edit("Twoo");
    agent.script = offline;
    await send("Two");
    expect(agent.messages.map(({ id }) => id)).toEqual(["q1", "a1", "q2", "a2"]);
    expect(input().value).toBe("Two");
    await press("Cancel");
    expect(input().value).toBe("");
  });
});

it("shows a tool as stopped when nothing works on it any more", async () => {
  agent.setMessages([
    { id: "q", role: "user", content: "Look" },
    {
      id: "m",
      role: "assistant",
      content: "",
      toolCalls: [
        {
          id: "c",
          type: "function",
          function: { name: "search_web", arguments: "{" },
        },
      ],
    },
  ]);
  await renderChat({ labels: { toolNames: { search_web: "Suche im Web" } } });
  screen.getByLabelText("Suche im Web, Stopped");
});

describe("what an answer is based on", () => {
  const sources = (list: unknown) =>
    ({
      type: "ACTIVITY_SNAPSHOT",
      messageId: "s",
      activityType: "ajora.sources",
      content: { sources: list },
      replace: true,
    }) as unknown as BaseEvent;

  it("is listed below it, and opens", async () => {
    agent.script = (run) =>
      of(
        started(run),
        ...says("a", "Coffee is from Ethiopia"),
        sources([
          { title: "Coffee", url: "https://www.example.com/coffee" },
          { title: "notes.pdf" },
          { url: "https://no.title" },
        ]),
        finished(run),
      );
    const onLinkPress = vi.fn();
    await renderChat({
      messageView: { assistantMessage: { onLinkPress } },
    });
    await send("Where is it from?");
    // The toolbar still belongs to the answer.
    screen.getByLabelText("Copy");
    expect(screen.queryByText("notes.pdf")).toBeNull();
    await pressText("Sources · 2");
    screen.getByText("example.com");
    await pressText("Coffee");
    expect(onLinkPress).toHaveBeenCalledWith("https://www.example.com/coffee");
  });

  it("is left out when it cannot be read", async () => {
    agent.script = (run) =>
      of(started(run), ...says("a", "Hi"), sources("?"), finished(run));
    await renderChat();
    await send("Hello");
    screen.getByText("Hi");
    expect(screen.queryByText(/Sources/)).toBeNull();
  });
});

it("starts a new conversation empty, also with an agent that had another", async () => {
  agent.script = (run) => of(started(run), ...says("a", "Hello"), finished(run));
  await renderChat({ threadId: "one" });
  await send("Hi");
  cleanup();
  await renderChat({ threadId: "two" });
  expect(agent.threadId).toBe("two");
  expect(screen.queryByText("Hello")).toBeNull();
});
