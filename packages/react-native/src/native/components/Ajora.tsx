import React, { useCallback, useContext, useMemo } from "react";
import { StatusBar, StyleSheet, useColorScheme, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from "react-native-safe-area-context";
import type { AjoraErrorEvent } from "../../core";
import { AjoraError, DEFAULT_AGENT_ID } from "../../shared";
import { useSessionHeaders, type GetToken } from "../hooks/use-session-headers";
import { DemoAgent } from "../lib/demo-agent";
import {
  AjoraProvider,
  type AjoraProviderProps,
} from "../providers/AjoraProvider";
import {
  AjoraThemeProvider,
  useAjoraTheme,
  type AjoraThemeCustomization,
} from "../providers/AjoraThemeProvider";
import { AjoraChat, type AjoraChatProps } from "./chat/AjoraChat";
import { WildcardToolCallRender } from "./chat/WildcardToolCallRender";
import AjoraChatLoadingState from "./chat/AjoraChatLoadingState";

export interface AjoraProps {
  /** The address of your server, for example `https://example.com/api/ajora`. */
  url?: string;
  /**
   * Answers from a script on the phone, to try the chat before there is a
   * server.
   */
  demo?: boolean;
  /**
   * The signed-in user's access token. Sent as `Authorization: Bearer …`, and
   * asked for again when the app comes back to the foreground and after the
   * server refused it. Give `Ajora` a `key` with the user's id, so that the
   * next user starts with an empty chat.
   */
  getToken?: GetToken;
  /** @default "default" */
  agentId?: string;
  /** Opens this conversation. Without it, a new one starts. */
  threadId?: string;
  /** Colors, type and spacing, for example `{ colors: { primary: "#0a7" } }`. */
  theme?: AjoraThemeCustomization;
  /** @default "system" */
  colorScheme?: "light" | "dark" | "system";
  /** Everything else that `AjoraProvider` accepts, such as `storage`. */
  provider?: Omit<
    AjoraProviderProps,
    "children" | "runtimeUrl" | "agents__unsafe_dev_only"
  >;
  /** Everything else that `AjoraChat` accepts, such as `labels`. */
  chat?: Omit<AjoraChatProps, "agentId" | "threadId">;
  /** Components that use Ajora's hooks, for example to add tools. */
  children?: React.ReactNode;
}

const FULL_SCREEN = ["top", "bottom"] as const;

/** Shows what the agent does. Your own renderers in `provider` replace it. */
const DEFAULT_TOOL_CALLS = [WildcardToolCallRender];

/**
 * A complete chat that fills the space it is given, with everything it needs
 * around it. For more than one screen with a chat, use `AjoraProvider` and
 * `AjoraChat`, which this is made of.
 *
 * @example
 * <Ajora url="https://example.com/api/ajora" getToken={getToken} />
 */
export function Ajora({
  url,
  demo = false,
  getToken,
  agentId = DEFAULT_AGENT_ID,
  threadId,
  theme,
  colorScheme = "system",
  provider,
  chat,
  children,
}: AjoraProps) {
  if (!url && !demo) {
    throw new AjoraError(
      "Ajora needs the `url` of your server, or `demo` to try it without one.",
      { kind: "configuration" },
    );
  }

  const safeAreaEdges = chat?.safeAreaEdges ?? FULL_SCREEN;
  const systemScheme = useColorScheme();
  const isDark =
    (colorScheme === "system" ? systemScheme : colorScheme) === "dark";
  const demoAgents = useMemo(
    () => (demo ? { [agentId]: new DemoAgent() } : undefined),
    [demo, agentId],
  );

  const { headers, isReady, renew } = useSessionHeaders({
    getToken: demo ? undefined : getToken,
    headers: provider?.headers,
    onError: (error) => console.error("Ajora: getToken failed", error),
  });
  const onProviderError = provider?.onError;
  const onError = useCallback(
    (event: AjoraErrorEvent) => {
      if (event.error.kind === "unauthorized") void renew();
      onProviderError?.(event);
    },
    [onProviderError, renew],
  );

  return (
    <GestureHandlerRootView style={styles.fill}>
      <WithSafeArea>
        <AjoraThemeProvider theme={theme} darkMode={isDark}>
          {safeAreaEdges.includes("top") ? (
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
          ) : null}
          {isReady ? (
            <AjoraProvider
              renderToolCalls={DEFAULT_TOOL_CALLS}
              {...provider}
              runtimeUrl={demo ? undefined : url}
              agents__unsafe_dev_only={demoAgents}
              headers={headers}
              onError={onError}
            >
              {children}
              <AjoraChat
                {...chat}
                safeAreaEdges={safeAreaEdges}
                agentId={agentId}
                threadId={threadId}
              />
            </AjoraProvider>
          ) : (
            <Loading />
          )}
        </AjoraThemeProvider>
      </WithSafeArea>
    </GestureHandlerRootView>
  );
}

/** A second provider would measure the insets again, and be late with them. */
function WithSafeArea({ children }: { children: React.ReactNode }) {
  const hasProvider = useContext(SafeAreaInsetsContext) !== null;
  return hasProvider ? children : <SafeAreaProvider>{children}</SafeAreaProvider>;
}

function Loading() {
  const { colors } = useAjoraTheme();
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <AjoraChatLoadingState />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
