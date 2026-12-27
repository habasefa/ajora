import type { ComposerNoticeProps } from "./ComposerNotice";

export type ComposerNoticeContent = Pick<ComposerNoticeProps, "text" | "action">;

/** What a `voiceInput` component gets from the composer that shows it. */
export interface AjoraVoiceInputProps {
  /** Adds what was said to the text box. */
  onText: (text: string) => void;
  /** While active, it takes the place of the composer's buttons. */
  onActiveChange: (isActive: boolean) => void;
  /** Says next to the text box what went wrong; null takes it away. */
  onNotice: (notice: ComposerNoticeContent | null) => void;
  disabled: boolean;
}
