import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AjoraIcon } from "../../../lib/icons";
import { useAjoraTheme } from "../../../providers/AjoraThemeProvider";

/** Above the composer: a message that waits, or the one being edited. */
export function ComposerBanner({
  icon,
  label,
  text,
  action,
  onDismiss,
  dismissLabel,
}: {
  icon: React.ComponentProps<typeof AjoraIcon>["name"];
  label: string;
  text?: string;
  action?: { label: string; onPress: () => void };
  onDismiss: () => void;
  dismissLabel: string;
}) {
  const { colors } = useAjoraTheme();
  return (
    <View style={[styles.banner, { backgroundColor: colors.surface }]}>
      <AjoraIcon name={icon} size={16} color={colors.textSecondary} />
      <Text
        style={[styles.text, { color: colors.text }]}
        numberOfLines={1}
        accessibilityLabel={text ? `${label}: ${text}` : label}
      >
        <Text style={{ color: colors.textSecondary }}>
          {text ? `${label}  ` : label}
        </Text>
        {text}
      </Text>
      {action ? (
        <Pressable
          onPress={action.onPress}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={action.label}
        >
          <AjoraIcon
            name="pencil-outline"
            size={16}
            color={colors.textSecondary}
          />
        </Pressable>
      ) : null}
      <Pressable
        onPress={onDismiss}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={dismissLabel}
      >
        <AjoraIcon name="close" size={18} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
