import {
  Ajora,
  AjoraChatInput,
  type AjoraChatInputProps,
  AjoraPopup,
  AjoraProvider,
  AjoraSidebar,
  AjoraThemeProvider,
  WildcardToolCallRender,
  useAjora,
  useAjoraColors,
} from "@ajora/react-native";
import { type ReactNode, useEffect, useRef } from "react";
import {
  ScrollView,
  Settings,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { BrandLook } from "./looks/BrandLook";
import { OwnLook } from "./looks/OwnLook";

/**
 * The screens in the pictures of the guides, without the tabs of the example.
 * What to show is given by launch arguments, so it needs no taps; see the
 * README.
 */
export function ScreenshotScreen({ url }: { url: string }) {
  const scene = String(Settings.get("scene") ?? "chat");

  if (scene === "demo") return <Ajora demo />;
  if (scene === "brand") {
    return (
      <Inside color="#F3F7F4">
        <BrandLook url={url} input={input} />
      </Inside>
    );
  }
  if (scene === "own") {
    return (
      <Inside color="#0B120E" isDark>
        <OwnLook url={url} firstMessage={MESSAGE} />
      </Inside>
    );
  }
  if (scene === "sidebar" || scene === "sheet") {
    return (
      <Around url={url}>
        <Guide />
        <AjoraSidebar
          defaultOpen={scene === "sheet"}
          input={input}
          collapsedPlaceholder="Ask about this guide"
          labels={LABELS}
          starterSuggestions={STARTERS}
        />
      </Around>
    );
  }
  if (scene === "popup") {
    return (
      <Around url={url}>
        <Guide />
        <AjoraPopup defaultOpen={false} labels={LABELS} />
      </Around>
    );
  }
  return (
    <Ajora
      url={url}
      chat={{ labels: LABELS, starterSuggestions: STARTERS, input }}
    />
  );
}

/** Sent as soon as the chat is connected. */
const MESSAGE = Settings.get("message") as string | undefined;

function SendingInput(props: AjoraChatInputProps) {
  const { runtimeConnectionStatus } = useAjora();
  const isConnected = runtimeConnectionStatus === "connected";
  const { onSubmitMessage } = props;
  const isSent = useRef(false);
  useEffect(() => {
    if (!isConnected || isSent.current || !MESSAGE) return;
    const timer = setTimeout(() => {
      isSent.current = true;
      onSubmitMessage?.(MESSAGE);
    }, 1500);
    return () => clearTimeout(timer);
  }, [isConnected, onSubmitMessage]);
  return <AjoraChatInput {...props} />;
}
const input = MESSAGE ? SendingInput : undefined;

const LABELS = {
  chatEmptyStateTitle: "Where to next?",
  chatEmptyStateSubtitle: "Plans, bookings and the weather",
  modalHeaderTitle: "Trip assistant",
  toolNames: {
    get_weather: "Checking the weather",
    search_web: "Searching the web",
    read_page: "Reading a page",
    delete_file: "Delete the file",
  },
};

const STARTERS = [
  {
    title: "Plan a weekend in Lisbon",
    message: "Plan a weekend in Lisbon",
    icon: "map-outline" as const,
  },
  {
    title: "What's the weather like?",
    message: "What's the weather like?",
    icon: "partly-sunny-outline" as const,
  },
  {
    title: "Research where coffee comes from",
    message: "Research where coffee comes from",
    icon: "search-outline" as const,
  },
];

const toolCalls = [WildcardToolCallRender];

/** What `Ajora` does by itself, for the chats that it is not made for. */
function Around({ url, children }: { url: string; children: ReactNode }) {
  const isDark = useColorScheme() === "dark";
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
        <AjoraThemeProvider darkMode={isDark}>
          <AjoraProvider runtimeUrl={url} renderToolCalls={toolCalls}>
            {children}
          </AjoraProvider>
        </AjoraThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Inside({
  color,
  isDark = false,
  children,
}: {
  color: string;
  isDark?: boolean;
  children: ReactNode;
}) {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <SafeAreaView
        edges={["top"]}
        style={[styles.fill, { backgroundColor: color }]}
      >
        {children}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** A screen of an app that gets a chat. */
function Guide() {
  const colors = useAjoraColors();
  const text = { color: colors.text };
  const muted = { color: colors.textSecondary };
  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.fill, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.guide}>
        <Text style={[styles.label, muted]}>City guide</Text>
        <Text style={[styles.title, text]}>Two days in Lisbon</Text>
        <Text style={[styles.body, text]}>
          The old town is small enough to walk, but steep enough to make you
          want the tram. Start early, and leave the afternoons open.
        </Text>
        {DAYS.map(({ title, plan }) => (
          <View
            key={title}
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.heading, text]}>{title}</Text>
            <Text style={[styles.body, muted]}>{plan}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const DAYS = [
  {
    title: "Saturday",
    plan: "Alfama before the crowds, lunch by the river, and the castle walls when the light turns.",
  },
  {
    title: "Sunday",
    plan: "Belém by tram, the tower and the monastery, then a slow walk back along the water.",
  },
];

const styles = StyleSheet.create({
  fill: { flex: 1 },
  guide: { padding: 24, gap: 16 },
  label: { fontSize: 14, fontWeight: "500" },
  title: { fontSize: 34, fontWeight: "700" },
  heading: { fontSize: 18, fontWeight: "600", marginBottom: 6 },
  body: { fontSize: 17, lineHeight: 25 },
  card: {
    padding: 18,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
