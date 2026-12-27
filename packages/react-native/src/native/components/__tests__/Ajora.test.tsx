/**
 * @vitest-environment jsdom
 */
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(
  () => () => import("../chat/__tests__/native-mocks"),
);
const system = vi.hoisted(() => ({
  scheme: "light",
  onAppState: [] as ((state: string) => void)[],
}));
vi.mock("react-native", async () => ({
  ...(await mocks()).reactNative,
  StatusBar: () => null,
  useColorScheme: () => system.scheme,
  AppState: {
    addEventListener: (_: string, listener: (state: string) => void) => {
      system.onAppState.push(listener);
      return {
        remove: () => {
          system.onAppState = system.onAppState.filter((l) => l !== listener);
        },
      };
    },
  },
}));
vi.mock("@shopify/flash-list", async () => (await mocks()).flashList);
vi.mock("@gorhom/bottom-sheet", async () => (await mocks()).bottomSheet);
vi.mock("react-native-reanimated", async () => (await mocks()).reanimated);
vi.mock("react-native-keyboard-controller", async () => (await mocks()).keyboardController);
vi.mock("react-native-gesture-handler", async () => (await mocks()).gestureHandler);
vi.mock("react-native-safe-area-context", async () => ({
  ...(await mocks()).safeArea,
  SafeAreaProvider: ({ children }: any) => (
    <div data-testid="safe-area-provider">{children}</div>
  ),
}));
vi.mock("react-native-controlled-mentions", async () => (await mocks()).mentions);
vi.mock("@react-native-vector-icons/ionicons/static", async () => (await mocks()).icon);
vi.mock("react-native-lightbox-v2", () => ({ default: ({ children }: any) => children }));
vi.mock("../chat/AjoraChatThinkingIndicator", () => ({ default: () => null }));
vi.mock("../../lib/optional-haptics", () => ({ haptics: null }));
vi.mock("expo-clipboard", () => ({ setStringAsync: vi.fn() }));
vi.mock("../../lib/fileSystem", () => ({ handleAttachmentSelection: vi.fn() }));
vi.mock("../../../markdown/RichText", () => ({
  default: ({ text }: any) => <span>{text}</span>,
}));

import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { useAjoraTheme } from "../../providers/AjoraThemeProvider";
import { useAjora } from "../../providers/AjoraProvider";
import { Ajora } from "../Ajora";

const textOf = (element: unknown) =>
  (element as { textContent: string }).textContent;
const URL = "http://server.test/api/ajora";

function Theme() {
  return <i data-testid="background">{useAjoraTheme().colors.background}</i>;
}
function Status() {
  return <i data-testid="status">{useAjora().runtimeConnectionStatus}</i>;
}
function Token() {
  const { ajora } = useAjora();
  return <i data-testid="token">{ajora.headers.Authorization ?? "none"}</i>;
}

beforeEach(() => {
  system.scheme = "light";
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 503 })),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Ajora", () => {
  it("says what is missing without a server or demo", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Ajora />)).toThrow(/needs the `url`/);
  });

  it("answers in the demo without a server", async () => {
    render(<Ajora demo />);
    const input = await screen.findByRole("textbox");
    fireEvent.change(input, { target: { value: "Show me formatting" } });
    fireEvent.click(screen.getByLabelText("Send message"));
    await waitFor(
      () => expect(screen.getByText(/And quotes\.$/)).toBeTruthy(),
      { timeout: 4000 },
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("follows the system's dark mode, unless told otherwise", async () => {
    system.scheme = "dark";
    const { unmount } = render(<Ajora demo><Theme /></Ajora>);
    const dark = textOf(await screen.findByTestId("background"));
    unmount();
    render(<Ajora demo colorScheme="light"><Theme /></Ajora>);
    expect(textOf(await screen.findByTestId("background"))).not.toBe(dark);
  });

  it("uses the app's safe area when there is one", () => {
    const { rerender } = render(<Ajora demo />);
    expect(screen.queryAllByTestId("safe-area-provider")).toHaveLength(1);
    rerender(
      <SafeAreaInsetsContext.Provider
        value={{ top: 0, bottom: 0, left: 0, right: 0 }}
      >
        <Ajora demo />
      </SafeAreaInsetsContext.Provider>,
    );
    expect(screen.queryAllByTestId("safe-area-provider")).toHaveLength(0);
  });

  it("sends nothing before it has the token, and renews it in the foreground", async () => {
    let give!: (token: string) => void;
    const getToken = vi
      .fn<() => Promise<string>>()
      .mockReturnValueOnce(new Promise((resolve) => (give = resolve)))
      .mockResolvedValue("second");
    render(<Ajora url={URL} getToken={getToken}><Token /></Ajora>);
    await act(async () => {});
    expect(fetch).not.toHaveBeenCalled();

    await act(async () => give("first"));
    expect(textOf(screen.getByTestId("token"))).toBe("Bearer first");

    await act(async () => system.onAppState.forEach((l) => l("active")));
    await waitFor(() =>
      expect(getToken.mock.calls.length).toBeGreaterThan(1),
    );
  });

  it("asks for a new token when the server refuses the old one, and goes on", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(fetch).mockImplementation(async (_, init) =>
      new Headers(init?.headers).get("Authorization") === "Bearer new"
        ? Response.json({
            version: "1",
            agents: { default: { name: "default", description: "" } },
          })
        : Response.json({ error: "UNAUTHORIZED" }, { status: 401 }),
    );
    const getToken = vi.fn(async () => "new").mockResolvedValueOnce("old");
    const onError = vi.fn();
    render(
      <Ajora url={URL} getToken={getToken} provider={{ onError }}>
        <Status />
      </Ajora>,
    );
    await waitFor(() =>
      expect(textOf(screen.getByTestId("status"))).toBe("connected"),
    );
    expect(onError).toHaveBeenCalled();
  });

  it("stops asking when the new token is refused too", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(fetch).mockImplementation(async () =>
      Response.json({ error: "UNAUTHORIZED" }, { status: 401 }),
    );
    const getToken = vi.fn(async () => "token");
    render(<Ajora url={URL} getToken={getToken} />);
    await waitFor(() => expect(getToken.mock.calls.length).toBeGreaterThan(1));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 300)));
    const calls = getToken.mock.calls.length;
    await act(async () => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(getToken).toHaveBeenCalledTimes(calls);
  });
});
