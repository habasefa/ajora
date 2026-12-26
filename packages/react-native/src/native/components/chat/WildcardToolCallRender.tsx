import * as React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AjoraIcon } from "../../lib/icons";
import { readableName } from "../../lib/readable";
import { defineToolCallRenderer } from "../../lib/define-tool-call-renderer";
import {
  AjoraChatDefaultLabels,
  useAjoraChatConfiguration,
} from "../../providers/AjoraChatConfigurationProvider";
import { useAjoraTheme } from "../../providers/AjoraThemeProvider";

/** JSON is indented, everything else stays as it is. */
function readableValue(value: unknown): string {
  if (typeof value !== "string") return JSON.stringify(value ?? {}, null, 2);
  try {
    const parsed = JSON.parse(value);
    return typeof parsed === "object"
      ? JSON.stringify(parsed, null, 2)
      : value;
  } catch {
    return value;
  }
}

/** What a tool call cannot know from its own message. */
export interface ToolCallPlace {
  /** The agent is still working on this answer. */
  isRunning: boolean;
  /** Another one is directly above or below. */
  hasPrevious: boolean;
  hasNext: boolean;
}

export const ToolCallPlaceContext = React.createContext<ToolCallPlace>({
  isRunning: true,
  hasPrevious: false,
  hasNext: false,
});

/**
 * Shows tool calls that have no renderer of their own: one line for each, which
 * opens to what went in and what came out.
 */
export const WildcardToolCallRender = defineToolCallRenderer({
  name: "*",
  render: function WildcardToolCall({ args, result, name, status }) {
    const [isExpanded, setIsExpanded] = React.useState(false);
    const { colors } = useAjoraTheme();
    const labels =
      useAjoraChatConfiguration()?.labels ?? AjoraChatDefaultLabels;
    const { isRunning, hasPrevious, hasNext } =
      React.useContext(ToolCallPlaceContext);

    const isComplete = status === "complete";
    // How the library, and most servers, report a tool that failed.
    const isFailed =
      isComplete && typeof result === "string" && /^Error:/.test(result);
    const isStopped = status === "inProgress" && !isRunning;
    const title = labels.toolNames[name] ?? readableName(name);
    const state = isFailed
      ? labels.toolCallFailedLabel
      : isComplete
        ? labels.toolCallCompleteLabel
        : isStopped
          ? labels.toolCallStoppedLabel
          : labels.toolCallRunningLabel;
    const note = isFailed || isStopped ? state : undefined;
    const line = { backgroundColor: colors.border };

    return (
      <View>
        <Pressable
          onPress={() => setIsExpanded((expanded) => !expanded)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`${title}, ${state}`}
          accessibilityState={{
            expanded: isExpanded,
            busy: !isComplete && !isStopped,
          }}
        >
          <View style={styles.rail}>
            <View style={styles.space}>
              {hasPrevious ? (
                <View style={[styles.line, styles.fromAbove, line]} />
              ) : null}
            </View>
            <View style={styles.icon}>
              {isComplete || isStopped ? (
                <AjoraIcon
                  name={
                    isFailed
                      ? "alert-circle-outline"
                      : isStopped
                        ? "remove-circle-outline"
                        : "checkmark"
                  }
                  size={18}
                  color={isFailed ? colors.error : colors.textSecondary}
                />
              ) : (
                <ActivityIndicator size="small" color={colors.textSecondary} />
              )}
            </View>
            <View style={styles.space}>
              {hasNext || isExpanded ? (
                <View
                  style={[styles.line, !isExpanded && styles.toBelow, line]}
                />
              ) : null}
            </View>
          </View>
          <Text
            style={[styles.name, { color: colors.textSecondary }]}
            numberOfLines={2}
          >
            {title}
          </Text>
          {note ? (
            <Text
              style={[
                styles.note,
                { color: isFailed ? colors.error : colors.textSecondary },
              ]}
            >
              {note}
            </Text>
          ) : null}
          <AjoraIcon
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={14}
            color={colors.textSecondary}
          />
        </Pressable>

        {isExpanded ? (
          <View style={styles.details}>
            <View style={styles.rail}>
              <View style={[styles.line, hasNext && styles.toBelow, line]} />
            </View>
            <View style={styles.sections}>
              <Section title={labels.toolCallArgumentsLabel} value={args} />
              {result !== undefined ? (
                <Section title={labels.toolCallResultLabel} value={result} />
              ) : null}
            </View>
          </View>
        ) : null}
      </View>
    );
  },
});

function Section({ title, value }: { title: string; value: unknown }) {
  const { colors } = useAjoraTheme();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {title}
      </Text>
      <Text
        style={[
          styles.code,
          { color: colors.text, backgroundColor: colors.assistantBubble },
        ]}
        selectable
      >
        {readableValue(value)}
      </Text>
    </View>
  );
}

/** Above and below the content of each message. */
const MESSAGE_GAP = 6;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
    gap: 10,
  },
  pressed: {
    opacity: 0.6,
  },
  /** The line that connects the calls runs through the icons. */
  rail: {
    alignSelf: "stretch",
    alignItems: "center",
    width: 20,
  },
  space: {
    flex: 1,
    alignItems: "center",
  },
  line: {
    position: "absolute",
    top: 0,
    bottom: 0,
    alignSelf: "center",
    width: 1,
  },
  // Across the space between two messages.
  fromAbove: {
    top: -MESSAGE_GAP,
  },
  toBelow: {
    bottom: -MESSAGE_GAP,
  },
  icon: {
    height: 22,
    justifyContent: "center",
  },
  name: {
    flexShrink: 1,
    paddingVertical: 8,
    fontSize: 15,
    lineHeight: 20,
  },
  note: {
    fontSize: 14,
  },
  details: {
    flexDirection: "row",
    gap: 10,
  },
  sections: {
    flex: 1,
    gap: 12,
    paddingTop: 2,
    paddingBottom: 12,
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 12,
  },
  code: {
    padding: 10,
    borderRadius: 8,
    overflow: "hidden",
    fontSize: 12,
    lineHeight: 18,
    fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
    // Code, also in a right-to-left language.
    writingDirection: "ltr",
  },
});

export default WildcardToolCallRender;
