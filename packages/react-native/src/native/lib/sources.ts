import type { ActivityMessage, Message } from "../../ag-ui";

/** The activity message that lists what the answer above it is based on. */
export const SOURCES_ACTIVITY = "ajora.sources";

export interface AjoraSource {
  title: string;
  /** Without one, the source is only named, for example a file. */
  url?: string;
}

const NO_SOURCES: AjoraSource[] = [];

/** The sources of an answer. The same array while nothing changes. */
export function sourcesOf(
  messages: ReadonlyArray<Message>,
  answerId: string,
): AjoraSource[] {
  const index = messages.findIndex(({ id }) => id === answerId);
  if (index === -1) return NO_SOURCES;
  for (const message of messages.slice(index + 1)) {
    // They stand at the end, below the last part of the answer.
    if (message.role === "user" || message.role === "assistant") break;
    if (isSources(message)) return read(message as ActivityMessage);
  }
  return NO_SOURCES;
}

export const isSources = (message: Message): boolean =>
  message.role === "activity" && message.activityType === SOURCES_ACTIVITY;

const known = new WeakMap<object, AjoraSource[]>();

/** Agents can send anything here, so only what can be shown is taken. */
function read({ content }: ActivityMessage): AjoraSource[] {
  const cached = known.get(content);
  if (cached) return cached;
  const list: unknown = content.sources;
  const sources = (Array.isArray(list) ? list : []).filter(
    (source): source is AjoraSource =>
      typeof source?.title === "string" &&
      source.title.trim() !== "" &&
      (source.url === undefined || typeof source.url === "string"),
  );
  known.set(content, sources);
  return sources;
}
