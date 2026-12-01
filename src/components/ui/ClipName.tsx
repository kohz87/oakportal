import { cx } from "./cx";

export interface ClipNameProps {
  /** The full name. In a sentence it is cut to about forty characters with an ellipsis, and shown whole on hover. */
  name: string;
  className?: string;
}

// A name inside a line of words ("For <client>", "<client> · logged by Mei"): a very long name stops at about forty characters
// instead of filling the line, and the full name is the hover text. Use ClipText for a name that stands on its own line.
export function ClipName({ name, className }: ClipNameProps) {
  return (
    <span className={cx("clip-name", className)} title={name}>
      {name}
    </span>
  );
}
