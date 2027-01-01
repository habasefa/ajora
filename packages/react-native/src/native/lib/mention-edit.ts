import type { MentionPart } from "./mentions";

type Range = { start: number; end: number };

/** Only search the unfinished @query before a collapsed caret. */
export function mentionQuery(parts: MentionPart[], { start, end }: Range) {
  if (start !== end) return;
  const part = parts.find((p) => !p.mention && p.start < end && end <= p.end);
  if (!part) return;
  const match = /(?:^|\s)@([^@\s]*(?: [^@\s]+){0,4} ?)$/.exec(
    part.text.slice(0, end - part.start),
  );
  if (match) return { keyword: match[1], start: end - match[1].length - 1, end };
  return undefined;
}

/**
 * Native inputs report the whole visible string. Map the replacement back to
 * the stored parts, keeping IDs even when two mentions have identical labels.
 * Selection and JS string offsets both count UTF-16 code units.
 */
export function editMentions(
  parts: MentionPart[],
  after: string,
  selection?: Range,
): { value: string; caret?: number } {
  if (!parts.some((part) => part.mention)) return { value: after };
  const before = parts.map((part) => part.text).join("");
  if (before === after) {
    return { value: parts.map((part) => part.value).join("") };
  }

  // Prefer the previous selection to resolve ambiguous repeated characters.
  // Some keyboards send a selection event first, so verify the boundaries.
  let matchedSelection = false;
  let start = 0;
  let end = before.length;
  const delta = after.length - before.length;
  if (selection) {
    const left = Math.min(selection.start, selection.end + delta);
    const right = selection.end;
    if (
      left >= 0 && right <= before.length &&
      after.startsWith(before.slice(0, left)) &&
      after.endsWith(before.slice(right))
    ) {
      matchedSelection = true;
      start = left;
      end = right;
    }
  }
  if (!matchedSelection) {
    while (start < before.length && before[start] === after[start]) start++;
    while (end > start && end + delta > start && before[end - 1] === after[end + delta - 1]) end--;
  }
  const inserted = after.slice(start, end + delta);
  // Backspace immediately after picking a suggestion also consumes its space.
  if (
    !inserted && end === start + 1 && before[start] === " " &&
    (end === before.length || before[end] === "\n") &&
    parts.some((p) => p.mention && p.end === start)
  ) start--;

  // The native caret is relative to the end of the line on Android. When
  // a partial edit expands to a whole reference, place it at the actual edit.
  let caret: number | undefined;
  for (const part of parts) {
    if (!part.mention || part.end <= start || part.start >= end) continue;
    if (start === end) {
      start = end = start - part.start < part.end - start ? part.start : part.end;
    } else {
      start = Math.min(start, part.start);
      end = Math.max(end, part.end);
    }
    caret = start + inserted.length;
  }
  return { value: replaceRange(parts, { start, end }, inserted), caret };
}

export function replaceRange(parts: MentionPart[], { start, end }: Range, inserted: string) {
  let prefix = "";
  let suffix = "";
  for (const part of parts) {
    const { text, mention, value } = part;
    if (!mention) {
      prefix += text.slice(0, Math.max(0, start - part.start));
      suffix += text.slice(Math.max(0, end - part.start));
      continue;
    }
    if (part.end <= start) prefix += value;
    else if (part.start >= end) suffix += value;
  }
  return prefix + inserted + suffix;
}
