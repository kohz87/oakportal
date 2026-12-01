import { cx } from "./cx";

export interface ClipTextProps {
  /** The full text. It is cut to one line with an ellipsis when it does not fit, and shown whole on hover. */
  text: string;
  className?: string;
}

// A single line of text that never makes its box wider than the screen: long names end in an ellipsis and the full name is the hover text.
export function ClipText({ text, className }: ClipTextProps) {
  return (
    <span className={cx("clip", className)} title={text}>
      {text}
    </span>
  );
}
