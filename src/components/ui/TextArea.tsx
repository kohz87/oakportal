import type { ComponentProps } from "react";
import { cx } from "./cx";

export type TextAreaProps = ComponentProps<"textarea">;

export function TextArea({ className, ...rest }: TextAreaProps) {
  return <textarea className={cx("input", className)} {...rest} />;
}
