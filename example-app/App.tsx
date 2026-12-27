import React, { useState } from "react";
import { StatusBar, StyleSheet, Text, Pressable, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { BrandLook } from "./looks/BrandLook";
import { DefaultLook } from "./looks/DefaultLook";
import { OwnLook } from "./looks/OwnLook";
import { ScreenshotScreen } from "./Screenshots";
import { SpeedTestScreen } from "./SpeedTest";

/** Without a server, the default look answers from a script on the phone. */
const url = process.env.EXPO_PUBLIC_AJORA_URL;

const LOOKS = {
  Default: DefaultLook,
  Brand: BrandLook,
  Own: OwnLook,
};
type Look = keyof typeof LOOKS;

export default function App() {
  const [look, setLook] = useState<Look>("Default");
  if (process.env.EXPO_PUBLIC_SPEED_TEST === "1") return <SpeedTestScreen />;
  if (process.env.EXPO_PUBLIC_SCREENSHOTS === "1" && url) {
    return <ScreenshotScreen url={url} />;
  }

  const Current = LOOKS[look];
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={["top"]}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.tabs} accessibilityRole="tablist">
          {(Object.keys(LOOKS) as Look[]).map((name) => (
            <Pressable
              key={name}
              onPress={() => setLook(name)}
              style={[styles.tab, name === look && styles.selected]}
              accessibilityRole="tab"
              accessibilityState={{ selected: name === look }}
            >
              <Text style={styles.label}>{name}</Text>
            </Pressable>
          ))}
        </View>
        <Current key={look} url={url} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#fff" },
  tabs: {
    flexDirection: "row",
    margin: 12,
    padding: 3,
    borderRadius: 12,
    backgroundColor: "#eee",
  },
  tab: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
  selected: { backgroundColor: "#fff" },
  label: { fontSize: 14, fontWeight: "500", color: "#222" },
});
