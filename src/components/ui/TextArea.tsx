import type { TextareaHTMLAttributes } from "react";
import { cx } from "./cx";

export type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function TextArea({ className, ...rest }: TextAreaProps) {
  return <textarea className={cx("input", className)} {...rest} />;
}
