import * as React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Interrupt } from "../../../ag-ui";
import { useInterrupts } from "../../hooks/use-interrupts";
import { readableDetails, readableName } from "../../lib/readable";
import {
  AjoraChatDefaultLabels,
  type AjoraChatLabels,
  useAjoraChatConfiguration,
} from "../../providers/AjoraChatConfigurationProvider";
import { useAjoraTheme } from "../../providers/AjoraThemeProvider";
import { AjoraApprovalCard } from "./AjoraApprovalCard";

export interface AjoraInterruptProps {
  interrupt: Interrupt;
  /** The tool that waits, if it is one, and what it was called with. */
  toolName?: string;
  args: Record<string, unknown>;
  /** The agent goes on with it. An approval is `{ approved: boolean }`. */
  answer: (payload: unknown) => void;
  /** The agent goes on without an answer. */
  cancel: () => void;
  /** The answer was given, and is on its way. */
  isAnswered: boolean;
}

/** Return `undefined` to keep the default. */
export type RenderInterrupt = (
  props: AjoraInterruptProps,
) => React.ReactElement | undefined;

export interface AjoraChatInterruptsProps {
  renderInterrupt?: RenderInterrupt;
}

const nameOf = (name: string, { toolNames }: AjoraChatLabels): string =>
  toolNames[name] ?? readableName(name);

/** What the agent asks before it goes on, below the last message. */
export function AjoraChatInterrupts({
  renderInterrupt,
}: AjoraChatInterruptsProps) {
  const agentId = useAjoraChatConfiguration()?.agentId;
  const { interrupts, answer, cancel, isAnswered } = useInterrupts({ agentId });
  if (interrupts.length === 0) return null;
  return (
    <View style={styles.list}>
      {interrupts.map((interrupt) => {
        const { toolName, args } = (interrupt.metadata ?? {}) as {
          toolName?: string;
          args?: Record<string, unknown>;
        };
        const props: AjoraInterruptProps = {
          interrupt,
          toolName,
          args: args ?? {},
          answer: (payload) => answer(interrupt.id, payload),
          cancel: () => cancel(interrupt.id),
          isAnswered: isAnswered(interrupt.id),
        };
        return (
          <React.Fragment key={interrupt.id}>
            {renderInterrupt?.(props) ?? <DefaultInterrupt {...props} />}
          </React.Fragment>
        );
      })}
    </View>
  );
}

function DefaultInterrupt(props: AjoraInterruptProps) {
  const { interrupt, toolName, args, answer, isAnswered } = props;
  const labels = useAjoraChatConfiguration()?.labels ?? AjoraChatDefaultLabels;
  const fields = Object.entries(
    (interrupt.responseSchema?.properties ?? {}) as Record<string, Field>,
  );
  const isApproval =
    fields.length === 0 || fields.every(([name]) => name === "approved");
  if (!isApproval) return <InputRequest {...props} fields={fields} />;
  return (
    <AjoraApprovalCard
      title={
        interrupt.message ??
        labels.approvalTitle.replace(
          "{tool}",
          nameOf(toolName ?? interrupt.reason, labels),
        )
      }
      details={readableDetails({ ...args, ...detailsOf(interrupt) })}
      state={isAnswered ? "sending" : "waiting"}
      onApprove={() => answer({ approved: true })}
      onDecline={() => answer({ approved: false })}
    />
  );
}

/** The part of JSON Schema that a phone can ask for without a form. */
interface Field {
  type?: string;
  description?: string;
  enum?: string[];
}

/** One question: a choice, or a line of text. */
function InputRequest({
  interrupt,
  toolName,
  answer,
  cancel,
  isAnswered,
  fields,
}: AjoraInterruptProps & { fields: [string, Field][] }) {
  const { colors } = useAjoraTheme();
  const labels = useAjoraChatConfiguration()?.labels ?? AjoraChatDefaultLabels;
  const [text, setText] = React.useState("");

  const [name, field] = fields[0]!;
  const isSupported = fields.length === 1 && field.type === "string";
  const canSend = text.trim().length > 0 && !isAnswered;
  const send = () => canSend && answer({ [name]: text.trim() });
  const { question, message, ...details } = detailsOf(interrupt);
  const title = [
    interrupt.message,
    question,
    message,
    field.description,
    nameOf(toolName ?? name, labels),
  ].find((value) => typeof value === "string" && value) as string;

  const button = (label: string, onPress: () => void, isMain = false) => (
    <Pressable
      key={label}
      onPress={onPress}
      disabled={isAnswered}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.choice,
        { borderColor: colors.border },
        isMain && {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        (pressed || isAnswered) && styles.dimmed,
      ]}
    >
      <Text
        style={[
          styles.choiceLabel,
          { color: isMain ? colors.onPrimary : colors.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        {title}
      </Text>
      {readableDetails(details).map(({ label, value }) => (
        <Text
          key={label}
          style={[styles.detail, { color: colors.textSecondary }]}
        >
          {label}: {value}
        </Text>
      ))}
      {!isSupported ? (
        <Text style={[styles.detail, { color: colors.textSecondary }]}>
          {labels.interruptUnsupportedLabel}
        </Text>
      ) : field.enum ? (
        field.enum.map((choice) =>
          button(choice, () => answer({ [name]: choice })),
        )
      ) : (
        <>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={send}
            editable={!isAnswered}
            returnKeyType="send"
            accessibilityLabel={title}
            placeholder={labels.interruptAnswerPlaceholder}
            placeholderTextColor={colors.placeholder}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border },
            ]}
          />
          {canSend ? button(labels.interruptSendLabel, send, true) : null}
        </>
      )}
      {button(labels.interruptSkipLabel, cancel)}
    </View>
  );
}

function detailsOf({ metadata }: Interrupt): Record<string, unknown> {
  const details = metadata?.details as unknown;
  if (typeof details === "string") return { message: details };
  return typeof details === "object" && details !== null
    ? (details as Record<string, unknown>)
    : {};
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: 16,
  },
  card: {
    marginVertical: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
  },
  detail: {
    fontSize: 14,
    lineHeight: 20,
  },
  input: {
    minHeight: 46,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  choice: {
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
  },
  choiceLabel: {
    fontSize: 16,
    fontWeight: "500",
    textAlign: "center",
  },
  dimmed: {
    opacity: 0.55,
  },
});
