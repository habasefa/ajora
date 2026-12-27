/**
 * @vitest-environment jsdom
 */
import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("react-native", async () => (await import("../../native/components/chat/__tests__/native-mocks")).reactNative);
vi.mock("@gorhom/bottom-sheet", async () => (await import("../../native/components/chat/__tests__/native-mocks")).bottomSheet);
vi.mock("react-native-reanimated", async () => (await import("../../native/components/chat/__tests__/native-mocks")).reanimated);
vi.mock("react-native-safe-area-context", async () => (await import("../../native/components/chat/__tests__/native-mocks")).safeArea);
vi.mock("react-native-controlled-mentions", async () => (await import("../../native/components/chat/__tests__/native-mocks")).mentions);
vi.mock("@react-native-vector-icons/ionicons/static", async () => (await import("../../native/components/chat/__tests__/native-mocks")).icon);
vi.mock("react-native-lightbox-v2", () => ({ default: ({ children }: any) => children }));
vi.mock("../../native/lib/optional-haptics", () => ({ haptics: undefined }));
vi.mock("../../native/lib/fileSystem", () => ({ handleAttachmentSelection: vi.fn() }));

const audio = vi.hoisted(() => ({
  granted: true,
  recorder: {
    uri: "file:///said.m4a",
    prepareToRecordAsync: async () => {},
    record: () => {},
    stop: async () => {},
  },
  deleted: 0,
}));
vi.mock("expo-audio", () => ({
  AudioQuality: {},
  IOSOutputFormat: {},
  requestRecordingPermissionsAsync: async () => ({ granted: audio.granted }),
  setAudioModeAsync: async () => {},
  useAudioRecorder: () => audio.recorder,
  useAudioRecorderState: () => ({ metering: -20, durationMillis: 61_000 }),
}));
vi.mock("expo-file-system", () => ({
  File: class {
    exists = true;
    base64 = async () => "c2FpZA==";
    delete = () => void audio.deleted++;
  },
}));

import { AjoraChatInput } from "../../native/components/chat/AjoraChatInput";
import { SheetHost } from "../../native/components/sheets/SheetHost";
import { AjoraProvider } from "../../native/providers/AjoraProvider";
import { VoiceInput } from "../VoiceInput";

let requests: Array<{ url: string; body: any }>;
let answer: () => Promise<Response>;

const press = (label: string) =>
  act(async () => {
    fireEvent.click(screen.getByLabelText(label));
  });
const input = () => screen.getByTestId("ajora-chat-input-text-input") as any;

async function renderComposer() {
  render(
    <AjoraProvider runtimeUrl="https://app.test/ajora">
      <SheetHost>
        <AjoraChatInput voiceInput={VoiceInput} onSubmitMessage={() => {}} />
      </SheetHost>
    </AjoraProvider>,
  );
  await act(async () => {});
}

beforeEach(() => {
  audio.granted = true;
  audio.deleted = 0;
  requests = [];
  answer = async () => Response.json({ text: " by bus " });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (!url.endsWith("/transcribe")) return Response.json({ agents: {} });
    requests.push({ url, body: JSON.parse(init.body as string) });
    return answer();
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("adds what was said to what was typed", async () => {
  await renderComposer();
  fireEvent.change(input(), { target: { value: "How do I get there" } });
  await press("Voice input");
  screen.getByText("1:01");
  expect(screen.queryByLabelText("Send message")).toBeNull();
  await press("Finish");
  expect(requests).toEqual([
    {
      url: "https://app.test/ajora/transcribe",
      body: { audio: "c2FpZA==", mimeType: "audio/mp4" },
    },
  ]);
  expect(input().value).toBe("How do I get there by bus");
  screen.getByLabelText("Send message");
  expect(audio.deleted).toBe(1);
});

it("sends nothing when cancelled", async () => {
  await renderComposer();
  await press("Voice input");
  await press("Cancel");
  expect(requests).toHaveLength(0);
  expect(audio.deleted).toBe(1);
  screen.getByLabelText("Voice input");
});

it("keeps the recording when the server does not answer", async () => {
  await renderComposer();
  answer = async () => {
    throw new TypeError("Network request failed");
  };
  await press("Voice input");
  await press("Finish");
  answer = async () => Response.json({ text: "Hello" });
  await act(async () => {
    fireEvent.click(screen.getByText("Try again"));
  });
  expect(requests).toHaveLength(2);
  expect(input().value).toBe("Hello");
  expect(screen.queryByText("Try again")).toBeNull();
});

it("offers no retry when the server cannot do it", async () => {
  await renderComposer();
  answer = async () =>
    Response.json(
      { error: "service_not_configured", message: "No service", retryable: false },
      { status: 503 },
    );
  await press("Voice input");
  await press("Finish");
  screen.getByLabelText("Dismiss");
  expect(screen.queryByText("Try again")).toBeNull();
});

it("can be cancelled while it is written down", async () => {
  await renderComposer();
  let finish = (_: Response) => {};
  answer = () => new Promise((resolve) => (finish = resolve));
  await press("Voice input");
  await press("Finish");
  await press("Cancel");
  await act(async () => finish(Response.json({ text: "Hello" })));
  expect(input().value).toBe("");
});

it("says how to allow the microphone", async () => {
  audio.granted = false;
  await renderComposer();
  await press("Voice input");
  screen.getByText("Allow the microphone in Settings to speak your message.");
  screen.getByText("Open Settings");
});
