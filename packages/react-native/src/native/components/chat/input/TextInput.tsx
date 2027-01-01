import React, { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  Text,
  StyleProp,
  StyleSheet,
  TextInput as RNTextInput,
  TextInputProps,
  TextStyle,
} from "react-native";
import {
  AjoraMentionSuggestions,
  type AjoraMentionSuggestionsProps,
  type MentionSuggestion,
} from "../AjoraMentionSuggestions";
import { editMentions, mentionQuery, replaceRange } from "../../../lib/mention-edit";
import { formatMention, parseMentions } from "../../../lib/mentions";
import { isDark } from "../../../lib/color";
import type { AjoraChatInputTheme, AjoraChatInputProps } from "./types";

export const LINE_HEIGHT = 20;

export interface AjoraChatTextInputProps extends Omit<TextInputProps, "style"> {
  style?: StyleProp<TextStyle>;
  testID?: string;
  colors?: AjoraChatInputTheme["colors"];
  mentionSuggestions?: MentionSuggestion[];
  onMentionSelect?: (suggestion: MentionSuggestion) => void;
  onMentionKeywordChange?: (keyword: string | null) => void;
  mentionTextStyle?: StyleProp<TextStyle>;
  mentionPrefix?: AjoraChatInputProps["mentionPrefix"];
  mentionLoading?: boolean;
  SuggestionItem?: React.ComponentType<any>;
  /** Replaces the list of mention suggestions. */
  MentionSuggestionsComponent?: React.ComponentType<AjoraMentionSuggestionsProps>;
  getMentionPlainString?: (suggestion: MentionSuggestion) => string;
  getMentionValue?: (suggestion: MentionSuggestion) => string;
  maxSuggestions?: number;
}

export const AjoraChatTextInput = forwardRef<RNTextInput, AjoraChatTextInputProps>(
  function AjoraChatTextInput(
    {
      style,
      placeholder = "Ask Ajora...",
      testID,
      colors,
      mentionSuggestions,
      mentionTextStyle,
      mentionPrefix,
      mentionLoading,
      SuggestionItem,
      maxSuggestions,
      onSelectionChange,
      onMentionSelect,
      onMentionKeywordChange,
      value,
      onChangeText,
      getMentionPlainString,
      getMentionValue,
      MentionSuggestionsComponent = AjoraMentionSuggestions,
      ...props
    },
    ref,
  ) {
    const [selection, setSelection] = useState({ start: 0, end: 0 });
    const pendingCaret = useRef<{ value: string; caret: number } | null>(null);
    const [correction, setCorrection] = useState<number>();
    // Android adjusts the cursor relative to the end when replacing styled
    // text. Wait for that update, then restore the caret for just one frame.
    useEffect(() => {
      const pending = pendingCaret.current;
      if (!pending || pending.value !== value) return;
      const frame = requestAnimationFrame(() => {
        pendingCaret.current = null;
        setCorrection(pending.caret);
      });
      return () => cancelAnimationFrame(frame);
    }, [value]);
    useEffect(() => {
      if (correction === undefined) return;
      const frame = requestAnimationFrame(() => setCorrection(undefined));
      return () => cancelAnimationFrame(frame);
    }, [correction]);
    const parts = useMemo(
      () => parseMentions(value ?? "", mentionPrefix?.text),
      [value, mentionPrefix?.text],
    );
    const query = mentionQuery(parts, selection);
    const hasMentions = parts.some((part) => part.mention);

    useEffect(() => {
      onMentionKeywordChange?.(query?.keyword ?? null);
    }, [query?.keyword, onMentionKeywordChange]);

    function selectMention(suggestion: MentionSuggestion) {
      if (!query) return;
      const name = getMentionPlainString?.(suggestion) ?? suggestion.name;
      const id = getMentionValue?.(suggestion) ?? suggestion.id;
      const next = parts.map((part) => part.text).join("")[query.end];
      const space = next === undefined || next === "\n" ? " " : "";
      onChangeText?.(replaceRange(parts, query, formatMention(name, id) + space));
      onMentionSelect?.(suggestion);
    }

    return (
      <>
        <MentionSuggestionsComponent
          keyword={query?.keyword}
          suggestions={mentionSuggestions}
          onSelect={selectMention}
          loading={mentionLoading}
          SuggestionItem={SuggestionItem}
          maxSuggestions={maxSuggestions}
        />

        <RNTextInput
          ref={ref}
          style={[styles.textInput, { color: colors?.text }, style]}
          placeholder={placeholder}
          placeholderTextColor={colors?.placeholder}
          selectionColor={colors?.primary}
          keyboardAppearance={
            isDark(colors?.inputBackground ?? "") ? "dark" : "light"
          }
          multiline
          textAlignVertical="top"
          autoCorrect
          autoCapitalize="sentences"
          keyboardType="default"
          scrollEnabled
          testID={testID}
          // iOS adds the placeholder of an empty input to its label itself.
          accessibilityLabel={
            Platform.OS === "ios" && !value ? undefined : placeholder
          }
          {...props}
          value={hasMentions ? undefined : value}
          selection={
            correction !== undefined
              ? { start: correction, end: correction }
              : props.selection
          }
          onSelectionChange={(event) => {
            setSelection(event.nativeEvent.selection);
            onSelectionChange?.(event);
          }}
          onChangeText={(next) => {
            const edit = editMentions(parts, next, selection);
            pendingCaret.current = edit.caret === undefined
              ? null
              : { value: edit.value, caret: edit.caret };
            onChangeText?.(edit.value);
          }}
        >
          {hasMentions ? (
            <Text>
              {parts.map((part) =>
                part.mention ? (
                  <Text
                    key={part.start}
                    style={mentionTextStyle ?? { fontWeight: "600", color: colors?.primary }}
                  >
                    {mentionPrefix ? (
                      <Text style={mentionPrefix.style}>{mentionPrefix.text}</Text>
                    ) : "@"}
                    {part.mention.name}
                  </Text>
                ) : part.text,
              )}
            </Text>
          ) : undefined}
        </RNTextInput>
      </>
    );
  },
);

AjoraChatTextInput.displayName = "AjoraChatInput.TextInput";

const styles = StyleSheet.create({
  textInput: {
    width: "100%",
    fontSize: 16,
    lineHeight: LINE_HEIGHT,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 0,
  },
});
