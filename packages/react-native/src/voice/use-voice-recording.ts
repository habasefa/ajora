import {
  AudioQuality,
  IOSOutputFormat,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  type RecordingOptions,
} from "expo-audio";
import { File } from "expo-file-system";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { AjoraRecording } from "../core";

/** Speech needs no more, and a minute is only about 250 kB. */
const SPEECH: RecordingOptions = {
  extension: ".m4a",
  sampleRate: 22_050,
  numberOfChannels: 1,
  bitRate: 32_000,
  isMeteringEnabled: true,
  android: { outputFormat: "mpeg4", audioEncoder: "aac" },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.MEDIUM,
  },
  web: { mimeType: "audio/webm", bitsPerSecond: 32_000 },
};

export class MicrophoneDeniedError extends Error {}

/** Records speech, and hands it over when it ends. */
export function useVoiceRecording(
  onRecorded: (recording: AjoraRecording) => void,
) {
  const recorder = useAudioRecorder(SPEECH);
  const [isRecording, setIsRecording] = useState(false);
  // Presses come faster than the microphone starts and stops.
  const isBusy = useRef(false);
  const latest = useRef({ onRecorded, isRecording });
  latest.current = { onRecorded, isRecording };

  const exclusively = useCallback(async (work: () => Promise<void>) => {
    if (isBusy.current) return;
    isBusy.current = true;
    try {
      await work();
    } finally {
      isBusy.current = false;
    }
  }, []);

  const start = useCallback(
    () =>
      exclusively(async () => {
        const { granted } = await requestRecordingPermissionsAsync();
        if (!granted) throw new MicrophoneDeniedError();
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
        await recorder.prepareToRecordAsync();
        recorder.record();
        setIsRecording(true);
      }),
    [exclusively, recorder],
  );

  const end = useCallback(
    (isWanted: boolean) =>
      exclusively(async () => {
        if (!latest.current.isRecording) return;
        setIsRecording(false);
        await recorder.stop();
        // Otherwise iOS plays everything through the earpiece.
        await setAudioModeAsync({ allowsRecording: false });
        if (!recorder.uri) return;
        const file = new File(recorder.uri);
        try {
          if (isWanted) {
            latest.current.onRecorded({
              audio: await file.base64(),
              mimeType: recorder.uri.endsWith(".webm")
                ? "audio/webm"
                : "audio/mp4",
            });
          }
        } finally {
          // What the user said stays on the phone no longer than needed.
          if (file.exists) file.delete();
        }
      }),
    [exclusively, recorder],
  );

  // The system stops the microphone in the background, so what was said until
  // then is what there is.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") void end(true);
    });
    return () => subscription.remove();
  }, [end]);

  return { recorder, isRecording, start, end };
}
