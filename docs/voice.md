# Voice input

A microphone in the composer. What the user says is recorded on the phone, written
down by your server, and put into the text box to be read before it is sent.

## The app

```bash
npx expo install expo-audio expo-asset
```

Tell iOS why, in `app.json`, and build the app again:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-audio",
        {
          "microphonePermission": "Speak your messages instead of typing them."
        }
      ]
    ]
  }
}
```

```tsx
import { Ajora } from "@ajora/react-native";
import { VoiceInput } from "@ajora/react-native/voice";

export default function AssistantScreen() {
  return (
    <Ajora
      url={process.env.EXPO_PUBLIC_AJORA_URL}
      chat={{ inputProps: { voiceInput: VoiceInput } }}
    />
  );
}
```

It has an import of its own, so that apps without it need neither the package nor
the permission.

A recording ends after five minutes or when the app goes to the background, and
what was said until then is kept. If the server cannot be reached, "Try again"
sends the same recording. The file is deleted from the phone right after.

## The server

[`@ajora/server`](../packages/server/README.md) needs a `transcriptionService`.
Any provider works; this one speaks OpenAI's protocol, which many share:

```ts
import { AjoraRuntime, TranscriptionService } from "@ajora/server";

class Whisper extends TranscriptionService {
  async transcribeFile({ audioFile }: { audioFile: File }) {
    const form = new FormData();
    form.append("file", audioFile, "speech.m4a");
    form.append("model", "whisper-1");
    const response = await fetch(
      "https://api.openai.com/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: form,
      },
    );
    if (!response.ok) {
      throw Object.assign(new Error(await response.text()), {
        status: response.status,
      });
    }
    return ((await response.json()) as { text: string }).text;
  }
}

const runtime = new AjoraRuntime({
  authenticate,
  agents,
  transcriptionService: new Whisper(),
});
```

The `status` on the error lets the app tell "too many requests" from a failure.
Only signed-in users reach it, but each recording costs you: limit it as you limit
your agent.

## Your own

`voiceInput` takes any component with `AjoraVoiceInputProps`: call `onText` with
the words, `onActiveChange` while it needs the whole row, and `onNotice` when
something went wrong. For recognition on the phone, for example, no server is
needed. `useAjora().ajora.transcribe({ audio, mimeType })` sends a recording of
yours.
