import type { InputHTMLAttributes } from "react";
import { cx } from "./cx";

export type TextInputProps = InputHTMLAttributes<HTMLInputElement>;

export function TextInput({ className, ...rest }: TextInputProps) {
  return <input className={cx("input", className)} {...rest} />;
}
