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

// A control for a feature that is decided for later (see DECISIONS.md): it stays where the mockup puts it,
// disabled, with a quiet note beside it, never a silent dead button.
export function DeferredControl({ label, connector, variant, size, icon }: DeferredControlProps) {
  const noteId = useId();
  const note = connector ? "Needs the " + connector + " connector" : "Comes after launch";
  return (
    <span className="deferred">
      <Button disabled variant={variant} size={size} icon={icon} aria-describedby={noteId} title={note}>
        {label}
      </Button>
      <span id={noteId} className="foot-note">
        {note}
      </span>
    </span>
  );
}
