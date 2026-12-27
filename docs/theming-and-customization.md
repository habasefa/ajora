# Theming

A theme sets the colors, type, spacing and corners of every part of the chat. For what a theme cannot do, there are
[slots](chat-ui.md#slots).

<img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/chat-light.webp" alt="An answer in the default light theme" width="240" /> <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/chat-dark.webp" alt="The same answer in the default dark theme" width="240" /> <img src="https://raw.githubusercontent.com/habasefa/ajora/master/media/brand-light.webp" alt="A chat in green with a sans-serif font" width="240" />

## Change a few colors

```tsx
<Ajora
  url={process.env.EXPO_PUBLIC_AJORA_URL}
  theme={{
    colors: {
      primary: "#1F6F54",
      userBubble: "#1F6F54",
      userBubbleText: "#fff",
    },
    borderRadius: { lg: 16 },
  }}
/>
```

What you leave out keeps its default. If you set only `primary`, the text on it is black or white, whichever is
readable.

## Dark mode

`Ajora` follows the phone. `colorScheme="light"` or `"dark"` fixes it. The app must allow dark mode at all, with
`"userInterfaceStyle": "automatic"` in `app.json`. `npx ajora init` adds it if there is no setting yet, and
`npx ajora doctor` says when the app is always light.

Colors that you set apply to both, so choose them by the scheme:

```tsx
import { Ajora } from "@ajora/react-native";
import { useColorScheme } from "react-native";

const light = { colors: { primary: "#1F6F54", background: "#F3F7F4" } };
const dark = { colors: { primary: "#7FD6B4", background: "#0D1512" } };

export default function AssistantScreen() {
  const isDark = useColorScheme() === "dark";
  return (
    <Ajora
      url={process.env.EXPO_PUBLIC_AJORA_URL}
      theme={isDark ? dark : light}
    />
  );
}
```

With `AjoraThemeProvider`, set `darkMode` yourself. It starts from the default dark colors:

```tsx
<AjoraThemeProvider darkMode theme={{ colors: { primary: "#7FD6B4" } }}>
  {children}
</AjoraThemeProvider>
```

## Presets

```tsx
<Ajora url={process.env.EXPO_PUBLIC_AJORA_URL} theme={themePresets.neutral} />
```

There are `light`, `dark`, `gemini`, `chatgpt`, `claude`, `claudeDark`, `neutral` and `neutralDark`. The default theme has
warm colors, one clay accent and a serif font for answers; `neutral` is black and white. A preset is either light or dark,
so set `colorScheme` to match.

`createPresetTheme(variant, size, colorScheme)` combines a density with a size: `default`, `minimal`, `bubbles`, `cards` or
`compact`, in `sm`, `md` or `lg`.

## A theme to reuse

`createAjoraTheme` fills in what is missing from the light or the dark default:

```tsx
import { createAjoraTheme } from "@ajora/react-native";

export const brandTheme = createAjoraTheme(
  {
    colors: {
      primary: "#0F766E",
      userBubble: "#0F766E",
      userBubbleText: "#FFFFFF",
    },
    typography: {
      regular: "Inter-Regular",
      medium: "Inter-Medium",
      bold: "Inter-Bold",
      reading: "Inter-Regular",
    },
  },
  "light",
);
```

`reading` is the font of answers and large titles. Load your fonts with `expo-font` before the chat is shown, or text can be
missing or fall back to another font.

## What is in a theme

| Token group    | Controls                                                                |
| -------------- | ----------------------------------------------------------------------- |
| `colors`       | Backgrounds, surfaces, text, borders, status, bubbles, input, and icons |
| `typography`   | Font families, `reading` for answers and titles; sizes; line heights    |
| `spacing`      | Shared `xs` through `xxl` spacing scale                                 |
| `borderRadius` | Shared `none` through `full` radii                                      |
| `shadows`      | `none`, `sm`, `md`, and `lg` shadow presets                             |

Text on `primary` uses `onPrimary`, and errors use `error` on `errorBackground`.

Components of your own can read the theme, so that they change with it:

```tsx
import { useAjoraColors, useAjoraSpacing } from "@ajora/react-native";
import { Text, View } from "react-native";

function CustomBanner() {
  const colors = useAjoraColors();
  const spacing = useAjoraSpacing();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        padding: spacing.md,
      }}
    >
      <Text style={{ color: colors.text }}>Connected</Text>
    </View>
  );
}
```

`useAjoraTheme()` returns the complete merged theme.

## One part only

Pass a `style` to the slot of that part:

```tsx
<AjoraChat
  style={{ backgroundColor: "#F7F7F5" }}
  scrollView={{ contentContainerStyle: { paddingHorizontal: 8 } }}
  inputProps={{ style: { paddingHorizontal: 8 } }}
  messageView={{
    userMessage: { messageRenderer: { style: { borderRadius: 16 } } },
    assistantMessage: { markdownRenderer: { style: { paddingHorizontal: 8 } } },
  }}
/>
```

## Contrast

Your colors are not checked for contrast. Try your theme in light and dark, with the largest text size of the phone. See
[Accessibility](localization-and-accessibility.md#accessibility).

## Next

- [Replace parts of the chat](chat-ui.md#slots).
- [Photos and files](attachments.md) have a guide of their own.
