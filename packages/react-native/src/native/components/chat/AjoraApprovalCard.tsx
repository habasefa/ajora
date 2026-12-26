import * as React from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { AjoraIcon } from "../../lib/icons";
import {
  AjoraChatDefaultLabels,
  useAjoraChatConfiguration,
} from "../../providers/AjoraChatConfigurationProvider";
import { useAjoraTheme } from "../../providers/AjoraThemeProvider";

/**
 * - `preparing`: the agent is still writing what it asks for
 * - `waiting`: the user can answer
 * - `sending`: the answer is on its way
 * - `approved`, `declined`: how the user answered
 * - `unanswered`: it was cancelled, or the user went on without answering
 */
export type AjoraApprovalState =
  | "preparing"
  | "waiting"
  | "sending"
  | "approved"
  | "declined"
  | "unanswered";

export interface AjoraApprovalDetail {
  label: string;
  value: string;
}

export interface AjoraApprovalCardProps {
  /** What is about to happen, e.g. "Refund $25?" */
  title: string;
  description?: string;
  /** What the user should check before answering. */
  details?: AjoraApprovalDetail[];
  state: AjoraApprovalState;
  onApprove?: () => void;
  onDecline?: () => void;
  approveLabel?: string;
  declineLabel?: string;
  /** For what cannot be undone, such as deleting: Approve is red. */
  isDestructive?: boolean;
  /** Below the details, e.g. a preview of the message to be sent. */
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Asks the user whether the agent may do something. */
export function AjoraApprovalCard({
  title,
  description,
  details = [],
  state,
  onApprove,
  onDecline,
  approveLabel,
  declineLabel,
  isDestructive = false,
  children,
  style,
}: AjoraApprovalCardProps) {
  const { colors } = useAjoraTheme();
  const labels = useAjoraChatConfiguration()?.labels ?? AjoraChatDefaultLabels;
  const isOpen = state === "waiting" || state === "sending";

  const wasWaitingRef = React.useRef(false);
  React.useEffect(() => {
    if (state !== "waiting" || wasWaitingRef.current) return;
    wasWaitingRef.current = true;
    AccessibilityInfo.announceForAccessibility(title);
  }, [state, title]);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        style,
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        {title}
      </Text>
      {description ? (
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {description}
        </Text>
      ) : null}

      {details.length > 0 ? (
        <View style={[styles.details, { borderColor: colors.border }]}>
          {details.map(({ label, value }) => (
            <View key={label} style={styles.detail} accessible>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {label}
              </Text>
              <Text style={[styles.value, { color: colors.text }]}>
                {value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {children}

      {isOpen ? (
        <View style={styles.actions}>
          <ActionButton
            label={declineLabel ?? labels.approvalDeclineLabel}
            onPress={onDecline}
            disabled={state === "sending"}
            color={colors.text}
            borderColor={colors.border}
          />
          <ActionButton
            label={approveLabel ?? labels.approvalApproveLabel}
            onPress={onApprove}
            disabled={state === "sending"}
            color={isDestructive ? colors.background : colors.onPrimary}
            backgroundColor={isDestructive ? colors.error : colors.primary}
          />
        </View>
      ) : (
        <Outcome state={state} />
      )}
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  disabled,
  color,
  backgroundColor,
  borderColor = backgroundColor,
}: {
  label: string;
  onPress?: () => void;
  disabled: boolean;
  color: string;
  backgroundColor?: string;
  borderColor?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor },
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

function Outcome({ state }: { state: AjoraApprovalState }) {
  const { colors } = useAjoraTheme();
  const labels = useAjoraChatConfiguration()?.labels ?? AjoraChatDefaultLabels;
  if (state === "preparing") {
    return (
      <ActivityIndicator
        size="small"
        color={colors.textSecondary}
        style={styles.outcome}
        accessibilityLabel={labels.toolCallRunningLabel}
      />
    );
  }
  const isApproved = state === "approved";
  return (
    <View style={styles.outcome} accessible>
      <AjoraIcon
        name={isApproved ? "checkmark-circle" : "close-circle-outline"}
        size={18}
        color={isApproved ? colors.success : colors.textSecondary}
      />
      <Text style={[styles.outcomeLabel, { color: colors.textSecondary }]}>
        {isApproved
          ? labels.approvalApprovedLabel
          : state === "declined"
            ? labels.approvalDeclinedLabel
            : labels.approvalUnansweredLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginVertical: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
  },
  description: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: -6,
  },
  details: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    gap: 10,
  },
  detail: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    maxWidth: "45%",
  },
  value: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
    // In both reading directions.
    textAlign: "auto",
  },
  actions: {
    // Long labels, or large text, go below each other.
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 4,
  },
  button: {
    flexGrow: 1,
    flexBasis: 120,
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  dimmed: {
    opacity: 0.55,
  },
  outcome: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    minHeight: 24,
  },
  outcomeLabel: {
    fontSize: 14,
  },
});
