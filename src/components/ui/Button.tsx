import type { ButtonHTMLAttributes } from "react";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./buttonClasses";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  /** Why the button cannot be used right now. It looks disabled, does nothing, and shows the reason as a tooltip (a natively disabled button gets no hover). */
  reason?: string;
}

export function Button({
  variant = "default",
  size = "md",
  icon,
  reason,
  className,
  type = "button",
  children,
  onClick,
  ...rest
}: ButtonProps) {
  // With a reason the button does nothing: no click handler, and never a submit button.
  const blocked = reason ? { type: "button" as const, "aria-disabled": true, title: reason } : { type, onClick };
  return (
    <button className={buttonClasses({ variant, size, className })} {...rest} {...blocked}>
      {icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </button>
  );
}
