export type MentionPart = {
  /** Visible text and offsets in the native input. */
  text: string;
  start: number;
  end: number;
  /** Stored text, including the ID for a completed reference. */
  value: string;
  mention?: { id: string; name: string };
};

/** Older callers passed an already serialized mention as its own ID. */
export function normalizeMentions(text: string): string {
  return text.replace(/\{@\}\[([^[\]]+)\]\((\{@\}\[\1\]\([^()]+\))\)/g, "$2");
}

/** Extract references from a draft or message without treating typed @words as links. */
export function parseMentions(value: string, prefix = "@"): MentionPart[] {
  const source = normalizeMentions(value);
  const parts: MentionPart[] = [];
  let offset = 0;
  let cursor = 0;
  function append(raw: string, mention?: MentionPart["mention"]) {
    if (!raw) return;
    const text = mention ? prefix + mention.name : raw;
    parts.push({ value: raw, text, start: offset, end: offset + text.length, mention });
    offset += text.length;
  }
  const pattern = /\{@\}\[((?:\\.|[^\\[\]\n])+)\]\(((?:\\.|[^\\()\n])+)\)/g;
  for (const match of source.matchAll(pattern)) {
    append(source.slice(cursor, match.index));
    append(match[0], {
      name: match[1].replace(/\\([\\[\]])/g, "$1"),
      id: match[2].replace(/\\([\\()])/g, "$1"),
    });
    cursor = match.index! + match[0].length;
  }
  append(source.slice(cursor));
  return parts;
}

export function formatMention(name: string, id: string): string {
  // Accept a legacy getMentionValue callback returning the entire token.
  if (id.startsWith("{@}[")) {
    const parts = parseMentions(id);
    if (parts.length === 1 && parts[0].mention) id = parts[0].mention.id;
  }
  const label = name.replace(/[\r\n]+/g, " ").replace(/[\\[\]]/g, "\\$&");
  const key = id.replace(/[\\()]/g, "\\$&");
  return `{@}[${label}](${key})`;
}
