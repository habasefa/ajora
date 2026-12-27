/** The activity message that lists what an answer is based on. */
export const SOURCES_ACTIVITY = "ajora.sources";

export interface Source {
  title: string;
  /** Without one, the source is only named, for example a file. */
  url?: string;
}
