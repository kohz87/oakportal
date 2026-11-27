import { useId, type ReactNode } from "react";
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
// like the mockup's button, disabled. The note is a tooltip and the accessible description, never a visible line.
export function DeferredControl({ label, connector, variant, size, icon }: DeferredControlProps) {
  const noteId = useId();
  const note = connector ? "Needs the " + connector + " connector" : "Comes after launch";
  return (
    <span className="deferred" title={note}>
      <Button disabled variant={variant} size={size} icon={icon} aria-describedby={noteId}>
        {label}
      </Button>
      <span id={noteId} className="sr-only">
        {note}
      </span>
    </span>
  );
}
