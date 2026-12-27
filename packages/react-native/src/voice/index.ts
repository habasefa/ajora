/**
 * Voice input, apart from the rest because it needs `expo-audio` and the
 * permission to use the microphone:
 *
 * ```tsx
 * import { VoiceInput } from "@ajora/react-native/voice";
 *
 * <Ajora url={url} chat={{ inputProps: { voiceInput: VoiceInput } }} />
 * ```
 */
export { VoiceInput } from "./VoiceInput";
