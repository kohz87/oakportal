import { cx } from "./cx";

export type ButtonVariant = "default" | "primary" | "danger" | "red" | "ghost";
export type ButtonSize = "md" | "sm";

const VARIANT_CLASS: Record<ButtonVariant, string | undefined> = {
  default: undefined,
  primary: "p",
  danger: "d",
  red: "r",
  ghost: "g",
};

export function buttonClasses(options: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}): string {
  const { variant = "default", size = "md", className } = options;
  return cx("btn", VARIANT_CLASS[variant], size === "sm" && "sm", className);
}
