import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { AjoraIcon } from "../../lib/icons";
import { useLinkPress } from "../../../markdown/use-link-press";
import {
  AjoraChatDefaultLabels,
  useAjoraChatConfiguration,
} from "../../providers/AjoraChatConfigurationProvider";
import { useAjoraTheme } from "../../providers/AjoraThemeProvider";
import type { AjoraSource } from "../../lib/sources";

export interface AjoraChatSourcesProps {
  sources: AjoraSource[];
  /** Receives every pressed link. Without it, web links are opened. */
  onLinkPress?: (url: string) => void;
  style?: StyleProp<ViewStyle>;
}

/** What an answer is based on: a count that opens the list. */
export function AjoraChatSources({
  sources,
  onLinkPress,
  style,
}: AjoraChatSourcesProps) {
  const { colors } = useAjoraTheme();
  const labels = useAjoraChatConfiguration()?.labels ?? AjoraChatDefaultLabels;
  const [isExpanded, setIsExpanded] = useState(false);
  const openLink = useLinkPress(onLinkPress);
  if (sources.length === 0) return null;

  const muted = { color: colors.textSecondary };
  return (
    <View style={[styles.container, style]}>
      <Pressable
        onPress={() => setIsExpanded((expanded) => !expanded)}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
      >
        <AjoraIcon
          name="globe-outline"
          size={16}
          color={colors.textSecondary}
        />
        <Text style={[styles.count, muted]}>
          {labels.sourcesLabel} · {sources.length}
        </Text>
        <AjoraIcon
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={14}
          color={colors.textSecondary}
        />
      </Pressable>
      {isExpanded
        ? sources.map(({ title, url }, index) => (
            <Pressable
              key={url ?? index}
              disabled={!url}
              onPress={() => url && openLink({ url })}
              style={({ pressed }) => [
                styles.source,
                pressed && styles.pressed,
              ]}
              accessibilityRole={url ? "link" : "text"}
            >
              <Text style={[styles.number, muted]}>{index + 1}</Text>
              <View style={styles.name}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={2}
                >
                  {title}
                </Text>
                {url ? (
                  <Text style={[styles.site, muted]} numberOfLines={1}>
                    {siteOf(url)}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))
        : null}
    </View>
  );
}

/** Where a link really goes, whatever its title says. */
const siteOf = (url: string): string =>
  /^https?:\/\/(?:[^/?#]*@)?(?:www\.)?([^/?#:]+)/i.exec(url)?.[1] ?? url;

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
  },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    minHeight: 36,
  },
  pressed: {
    opacity: 0.6,
  },
  count: {
    fontSize: 14,
  },
  source: {
    flexDirection: "row",
    gap: 10,
    minHeight: 44,
    paddingVertical: 6,
  },
  number: {
    minWidth: 16,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  name: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
  },
  site: {
    fontSize: 13,
    lineHeight: 18,
  },
});

export default AjoraChatSources;
