import {
  Ajora,
  type AjoraChatProps,
  defineToolCallRenderer,
  themePresets,
  WildcardToolCallRender,
} from "@ajora/react-native";
import { StyleSheet, Text, View } from "react-native";
import { z } from "zod";

const FOREST = "#1F6F54";

/** One tool gets a card of its own. The others keep the default line. */
const WeatherCard = defineToolCallRenderer({
  name: "get_weather",
  args: z.object({ city: z.string() }),
  render: ({ args, result }) => {
    const weather = readWeather(result);
    return (
      <View style={styles.weather} accessible>
        <Text style={styles.city}>{args.city ?? "…"}</Text>
        <Text style={styles.degrees}>
          {weather ? `${weather.celsius}°` : "…"}
        </Text>
        <Text style={styles.city}>{weather?.sky ?? "Looking outside"}</Text>
      </View>
    );
  },
});

const Weather = z.object({ celsius: z.number(), sky: z.string() });

/** What a tool returns is written by others, so check it. */
function readWeather(result: string | undefined) {
  try {
    return Weather.safeParse(JSON.parse(result ?? "")).data;
  } catch {
    return undefined;
  }
}

const toolCalls = [WeatherCard, WildcardToolCallRender];

const starters = [
  { title: "What's the weather like?", message: "What's the weather like?" },
  { title: "Research my trip", message: "Research my trip" },
];

/** The default chat with a brand on it: colors, type, words and one card. */
export function BrandLook({
  url,
  input,
}: {
  url?: string;
  input?: AjoraChatProps["input"];
}) {
  return (
    <Ajora
      url={url}
      demo={!url}
      colorScheme="light"
      theme={{
        colors: {
          primary: FOREST,
          background: "#F3F7F4",
          surface: "#FFFFFF",
          inputBackground: "#FFFFFF",
          userBubble: FOREST,
          userBubbleText: "#FFFFFF",
          border: "#D5E2DB",
        },
        typography: { reading: themePresets.neutral.typography.reading },
      }}
      provider={{ renderToolCalls: toolCalls }}
      chat={{
        safeAreaEdges: ["bottom"],
        input,
        starterSuggestions: starters,
        labels: {
          chatInputPlaceholder: "Where to next?",
          chatDisclaimerText: "Check opening hours before you leave.",
        },
        emptyState: {
          iconName: "leaf-outline",
          title: "Hi, I'm Trail",
          subtitle: "I plan your days outside.",
        },
      }}
    />
  );
}

const styles = StyleSheet.create({
  weather: {
    alignSelf: "flex-start",
    minWidth: 180,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#DCEBE3",
  },
  city: { fontSize: 14, color: "#24483A" },
  degrees: { fontSize: 40, fontWeight: "300", color: "#12362A" },
});
