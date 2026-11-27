import type { ReactNode } from "react";
import { Button } from "./Button";
import type { ButtonSize, ButtonVariant } from "./buttonClasses";
import type { IconName } from "./icons";

export interface DeferredControlProps {
  /** The control's label, as the mockup shows it. */
  label: ReactNode;
  /** Name of the connector the control needs, for example "ACRA". Without it the note is "Comes after launch". */
  connector?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
}

// A control for a feature that is decided for later (see DECISIONS.md): it stays where the mockup puts it and looks
// like the mockup's button, disabled. The note is the button's reason (tooltip and accessible description), never a visible line.
export function DeferredControl({ label, connector, variant, size, icon }: DeferredControlProps) {
  const note = connector ? "Needs the " + connector + " connector" : "Comes after launch";
  return (
    <Button reason={note} variant={variant} size={size} icon={icon}>
      {label}
    </Button>
  );
}
