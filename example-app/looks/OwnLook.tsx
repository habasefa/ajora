import {
  AjoraProvider,
  useAjora,
  useChat,
  type Message,
} from "@ajora/react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  KeyboardProvider,
  useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** None of Ajora's components: `useChat` has the conversation, you draw it. */
export function OwnLook({
  url,
  firstMessage,
}: {
  url?: string;
  firstMessage?: string;
}) {
  if (!url) {
    return (
      <Text style={styles.hint}>
        This look needs a server. Start the demo server and set
        EXPO_PUBLIC_AJORA_URL, as the README says.
      </Text>
    );
  }
  return (
    <AjoraProvider runtimeUrl={url}>
      <KeyboardProvider>
        <Chat firstMessage={firstMessage} />
      </KeyboardProvider>
    </AjoraProvider>
  );
}

function Chat({ firstMessage }: { firstMessage?: string }) {
  const chat = useChat();
  const isConnected = useAjora().runtimeConnectionStatus === "connected";
  const isFirstSent = useRef(false);
  useEffect(() => {
    if (!firstMessage || !isConnected || isFirstSent.current) return;
    isFirstSent.current = true;
    void chat.send(firstMessage);
  }, [chat, firstMessage, isConnected]);
  const [text, setText] = useState("");
  const { bottom } = useSafeAreaInsets();
  const keyboard = useReanimatedKeyboardAnimation();
  const aboveKeyboard = useAnimatedStyle(() => ({
    paddingBottom: Math.max(bottom, -keyboard.height.value),
  }));
  // An inverted list starts at its end, where a chat goes on.
  const messages = useMemo(
    () =>
      chat.messages
        .filter(({ role }) => role === "user" || role === "assistant")
        .reverse(),
    [chat.messages],
  );

  const send = () => {
    if (!text.trim()) return;
    void chat.send(text.trim());
    setText("");
  };

  return (
    <Animated.View style={[styles.root, aboveKeyboard]}>
      <FlatList
        inverted
        data={messages}
        keyExtractor={({ id }) => id}
        renderItem={({ item }) => <Line message={item} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
      />

      {chat.interrupts.map(({ id, message }) => (
        <View key={id} style={styles.question}>
          <Text style={styles.text}>{message ?? "Go on?"}</Text>
          <Key label="y" onPress={() => chat.answer(id, { approved: true })} />
          <Key label="n" onPress={() => chat.answer(id, { approved: false })} />
        </View>
      ))}
      {chat.error ? (
        <View style={styles.question} accessibilityRole="alert">
          <Text style={styles.text}>! {chat.error.kind}</Text>
          <Key label="retry" onPress={chat.retry} />
        </View>
      ) : null}

      <View style={styles.composer}>
        <Text style={styles.prompt}>{">"}</Text>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={send}
          submitBehavior="submit"
          placeholder="ask"
          placeholderTextColor={DIM}
          accessibilityLabel="Message"
        />
        {chat.isRunning ? (
          <Key label="stop" onPress={chat.stop} />
        ) : (
          <Key label="send" onPress={send} />
        )}
      </View>
    </Animated.View>
  );
}

function Line({ message }: { message: Message }) {
  const isUser = message.role === "user";
  if (typeof message.content !== "string" || !message.content) return null;
  return (
    <Text style={[styles.text, isUser && styles.prompt]} selectable>
      {isUser ? `> ${message.content}` : message.content}
    </Text>
  );
}

function Key({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.key} accessibilityRole="button">
      <Text style={styles.prompt}>[{label}]</Text>
    </Pressable>
  );
}

const GREEN = "#7CFFB2";
const DIM = "#5C7567";
const mono = {
  fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
  fontSize: 14,
  lineHeight: 22,
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0B120E" },
  hint: { padding: 24, fontSize: 16, lineHeight: 24 },
  list: { padding: 16, gap: 14 },
  text: { ...mono, color: "#D6E5DC", flexShrink: 1 },
  prompt: { ...mono, color: GREEN },
  question: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 8,
  },
  key: { minWidth: 44, minHeight: 44, justifyContent: "center" },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: DIM,
  },
  input: { ...mono, lineHeight: undefined, flex: 1, color: "#fff" },
});
