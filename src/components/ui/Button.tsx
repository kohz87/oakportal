import { useId, type ButtonHTMLAttributes } from "react";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./buttonClasses";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  /** Why the button cannot be used right now. It looks disabled, does nothing, stays focusable, and shows the reason under it on hover, focus or tap (and as its accessible description). */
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
  const noteId = useId();
  // With a reason the button does nothing: no click handler, and never a submit button.
  const blocked = reason ? { type: "button" as const, "aria-disabled": true, "aria-describedby": noteId } : { type, onClick };
  const button = (
    <button className={buttonClasses({ variant, size, className })} {...rest} {...blocked}>
      {icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </button>
  );
  if (!reason) return button;
  return (
    <span className="btn-reason">
      {button}
      <span id={noteId} className="reason-note">
        {reason}
      </span>
    </span>
  );
}
