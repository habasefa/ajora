# Attachments

Users can add photos from the camera or the library, and files. Ajora has the sheet to
choose them, checks size and type, shows progress, and offers a retry when an upload
fails. Storing the file is up to you, because only you know where it may go.

## 1. Upload the file

The attachment button appears once the provider has `uploadAttachment`. It gets the local
file and returns its address:

```tsx
import { Ajora, type UploadAttachmentFn } from "@ajora/react-native";

/** Asks your server for a place to put the file, and puts it there. */
const uploadAttachment: UploadAttachmentFn = async (
  file,
  { signal, onProgress },
) => {
  const response = await fetch("https://example.com/api/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.displayName, type: file.mimeType }),
    signal,
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { uploadUrl, url, key } = await response.json();

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    signal.addEventListener("abort", () => request.abort());
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress((loaded / total) * 100);
    request.onload = () =>
      request.status < 300
        ? resolve()
        : reject(new Error(`HTTP ${request.status}`));
    request.onerror = () => reject(new Error("The upload failed"));
    request.onabort = () =>
      reject(Object.assign(new Error("Cancelled"), { name: "AbortError" }));
    request.open("PUT", uploadUrl);
    request.setRequestHeader("Content-Type", file.mimeType);
    request.send({ uri: file.uri } as never);
  });
  return { url, key };
};

const provider = {
  uploadAttachment,
  attachmentLimits: {
    maxAttachments: 2,
    maxFileSizeBytes: 4 * 1024 * 1024,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
};

export default function AssistantScreen() {
  return <Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} provider={provider} />;
}
```

What Ajora expects of the function:

- It resolves with `{ url }` once the server can read the file. Never return a `file://`
  address: a server cannot read the phone. `key` is an ID of your storage, sent along with
  the message. Add `mimeType` and `displayName` if the upload converted the file.
- It calls `onProgress` with values from 0 to 100.
- It stops when `signal` is aborted, and rejects with an `AbortError`.
- It rejects with any other error when it fails. The attachment then shows a retry.

A message can be sent once all its uploads are done.

## 2. Say which files the server may read

`@ajora/server` downloads images itself, to pass them on to the model. It would be unsafe
to accept any URL: a user could read other people's files, or reach your private network.
So it refuses images until the runner has a policy:

```ts
import { PostgresAgentRunner } from "@ajora/postgres";
import type { ImagePolicy } from "@ajora/server";

const images: ImagePolicy = {
  // This user uploaded it. Checked before the answer starts.
  isOwnImage: (url, userId) =>
    url.origin === "https://uploads.example.com" &&
    url.pathname.startsWith(`/${userId}/`),
  // It is in your storage. Checked again just before the download.
  isStorageUrl: (url) => url.origin === "https://uploads.example.com",
};

export const runner = new PostgresAgentRunner({
  connectionString: process.env.DATABASE_URL!,
  images,
});
```

`InMemoryAgentRunner` takes the same `images`. For `MastraAgent`, pass
`images: { isStorageUrl }` too, since it is what downloads the files.

If your storage is private, sign the URLs in the
[`prepareMessages`](postgres.md#limits-billing-and-moderation) hook. The stored messages
keep the address without the signature.

## Limits

|                       | The app, by default                       | `@ajora/server`                                    |
| --------------------- | ----------------------------------------- | -------------------------------------------------- |
| Types                 | JPEG, PNG, WebP, HEIC, PDF and plain text | JPEG, PNG and WebP                                 |
| Size of a file        | 25 MB                                     | 4 MB, and 2560 pixels on the longer side           |
| Files in a message    | 10                                        | 2                                                  |
| Images the model sees | –                                         | The latest 4 of the chat, older ones become a note |

The app's defaults are wider because other servers may accept more. **With
`@ajora/server`, set `attachmentLimits` as above**, so that users hear about a limit when
they choose the file and not when they send it. Phones often take photos in HEIC and with
more than 2560 pixels: convert them in `uploadAttachment` or on your server.

The server does not pass PDFs or text files on to the model.

## Change the sheet

`attachmentOptions` of the composer changes the choices, `attachmentPicker` replaces the
sheet, and `onAttachmentRejected` lets you say yourself why a file was refused:

```tsx
<AjoraChat
  inputProps={{
    attachmentOptions: [
      { id: "gallery", label: "Photos", icon: "images-outline" },
    ],
    onAttachmentRejected: (rejections) =>
      console.log(rejections.map(({ code }) => code)),
  }}
/>
```

For a composer of your own, `useAttachmentUploader` has the same checks, progress and
retries without an interface.

## Permissions

`expo-image-picker` asks for the camera and the photo library. Write your own reasons in
`app.json`, since Apple rejects vague ones, and build the app again:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-image-picker",
        {
          "cameraPermission": "Take a photo to ask about it.",
          "photosPermission": "Choose a photo to ask about it."
        }
      ]
    ]
  }
}
```
