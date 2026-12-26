import { useAudioRecorderState, type AudioRecorder } from "expo-audio";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AccessibilityInfo,
  Linking,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { AjoraRecording } from "../core";
import { AjoraChatIconButton } from "../native/components/chat/input/IconButton";
import type { AjoraVoiceInputProps } from "../native/components/chat/input/voice";
import { canUserRetry, getErrorText } from "../native/lib/describe-error";
import {
  AjoraChatDefaultLabels,
  useAjoraChatConfiguration,
} from "../native/providers/AjoraChatConfigurationProvider";
import { useAjora } from "../native/providers/AjoraProvider";
import { useAjoraTheme } from "../native/providers/AjoraThemeProvider";
import { AjoraError } from "../shared";
import { MicrophoneDeniedError, useVoiceRecording } from "./use-voice-recording";

const MAX_SECONDS = 5 * 60;

/**
 * A microphone in the composer. What the user says goes to the server's
 * `transcriptionService`, and its text into the text box, to be read and
 * changed before it is sent.
 */
export function VoiceInput({
  onText,
  onActiveChange,
  onNotice,
  disabled,
}: AjoraVoiceInputProps) {
  const { ajora } = useAjora();
  const { colors } = useAjoraTheme();
  const labels = useAjoraChatConfiguration()?.labels ?? AjoraChatDefaultLabels;
  const [isTranscribing, setIsTranscribing] = useState(false);
  const request = useRef<AbortController | null>(null);

  const transcribe = useCallback(
    async (recording: AjoraRecording) => {
      onNotice(null);
      setIsTranscribing(true);
      const controller = new AbortController();
      request.current = controller;
      try {
        const { signal } = controller;
        const text = (await ajora.transcribe(recording, { signal })).trim();
        if (signal.aborted) return;
        if (text) onText(text);
        else onNotice({ text: labels.voiceNothingHeardError });
      } catch (error) {
        if (controller.signal.aborted) return;
        const failure = AjoraError.from(error);
        onNotice({
          text: getErrorText(failure, labels),
          // Nobody wants to say it all again.
          action: canUserRetry(failure)
            ? {
                label: labels.errorRetry,
                onPress: () => void transcribe(recording),
              }
            : undefined,
        });
      } finally {
        if (request.current === controller) setIsTranscribing(false);
      }
    },
    [ajora, labels, onNotice, onText],
  );
  useEffect(() => () => request.current?.abort(), []);

  const { recorder, isRecording, start, end } = useVoiceRecording(
    (recording) => void transcribe(recording),
  );

  const isActive = isRecording || isTranscribing;
  useEffect(() => onActiveChange(isActive), [isActive, onActiveChange]);
  useEffect(() => {
    if (isRecording) {
      AccessibilityInfo.announceForAccessibility(labels.voiceListeningLabel);
    }
  }, [isRecording, labels.voiceListeningLabel]);

  const handleFailure = (error: unknown) => {
    if (error instanceof MicrophoneDeniedError) {
      onNotice({
        text: labels.voiceDeniedError,
        action: {
          label: labels.openSettings,
          onPress: () => void Linking.openSettings(),
        },
      });
      return;
    }
    console.warn("[ajora] The microphone failed:", error);
    onNotice({ text: labels.voiceMicrophoneError });
  };

  const handleStart = () => {
    onNotice(null);
    start().catch(handleFailure);
  };
  const handleEnd = (isWanted: boolean) => end(isWanted).catch(handleFailure);

  if (!isActive) {
    return (
      <AjoraChatIconButton
        icon="mic-outline"
        color={colors.iconDefault}
        onPress={handleStart}
        disabled={disabled}
        accessibilityLabel={labels.chatInputToolbarStartTranscribeButtonLabel}
      />
    );
  }

  return (
    <View style={styles.row}>
      <AjoraChatIconButton
        icon="close"
        color={colors.iconDefault}
        onPress={() => {
          if (isRecording) void handleEnd(false);
          else request.current?.abort();
          setIsTranscribing(false);
        }}
        accessibilityLabel={labels.chatInputToolbarCancelTranscribeButtonLabel}
      />
      {isRecording ? (
        <Level recorder={recorder} onTooLong={() => void handleEnd(true)} />
      ) : (
        <Text
          style={[styles.status, { color: colors.textSecondary }]}
          numberOfLines={1}
          accessibilityLiveRegion="polite"
        >
          {labels.voiceTranscribingLabel}
        </Text>
      )}
      {isRecording ? (
        <AjoraChatIconButton
          icon="checkmark"
          color={colors.onPrimary}
          style={{ backgroundColor: colors.primary }}
          onPress={() => void handleEnd(true)}
          accessibilityLabel={labels.chatInputToolbarFinishTranscribeButtonLabel}
        />
      ) : (
        <View style={styles.spinner}>
          <ActivityIndicator size="small" color={colors.textSecondary} />
        </View>
      )}
    </View>
  );
}

const BARS = 28;
const QUIET_DB = -50;

/** How loud it was lately, and for how long the microphone has been on. */
function Level({
  recorder,
  onTooLong,
}: {
  recorder: AudioRecorder;
  onTooLong: () => void;
}) {
  const { colors } = useAjoraTheme();
  const { metering = QUIET_DB, durationMillis } = useAudioRecorderState(
    recorder,
    100,
  );
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  useEffect(() => {
    const level = Math.min(1, Math.max(0, 1 - metering / QUIET_DB));
    setLevels((earlier) => [...earlier.slice(1), level]);
  }, [metering, durationMillis]);

  const seconds = Math.floor(durationMillis / 1_000);
  const isTooLong = seconds >= MAX_SECONDS;
  useEffect(() => {
    if (isTooLong) onTooLong();
    // Once, however often the parent redraws.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTooLong]);

  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <>
      <View
        style={styles.bars}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {levels.map((level, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              { height: 3 + level * 21, backgroundColor: colors.textSecondary },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.time, { color: colors.textSecondary }]}>{time}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  status: {
    flex: 1,
    fontSize: 14,
  },
  spinner: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  bars: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 24,
    overflow: "hidden",
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
  },
  time: {
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
});
