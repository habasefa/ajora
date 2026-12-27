import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ajora } from "@ajora/react-native";
import { VoiceInput } from "@ajora/react-native/voice";

/** What you get without changing anything, with the options most apps want. */
export function DefaultLook({ url }: { url?: string }) {
  return (
    <Ajora
      url={url}
      demo={!url}
      colorScheme="light"
      // Drafts survive closing the app.
      provider={{ storage: AsyncStorage }}
      chat={{
        safeAreaEdges: ["bottom"],
        // Speech needs a server that writes it down.
        inputProps: { voiceInput: url ? VoiceInput : undefined },
      }}
    />
  );
}
