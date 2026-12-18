import { Button, TogglePill } from "@/components/ui";
import type { WizardCopyRecipient } from "../_lib/wizard-types";

export interface CcRowProps {
  copy: WizardCopyRecipient;
  /** On the workspace list: copied on every new envelope. */
  always: boolean;
  /** A save of the Always CC list is running; the switch is disabled meanwhile. */
  busy: boolean;
  canSetAlwaysCc: boolean;
  onAlways: (on: boolean) => void;
  /** Takes the person off this envelope only. */
  onRemove: () => void;
}

// One person copied on this envelope: name and email, the Always CC switch and Remove.
export function CcRow({ copy, always, busy, canSetAlwaysCc, onAlways, onRemove }: CcRowProps) {
  return (
    <div className="li esg-wrap-row">
      <span className="a">
        <b>{copy.name}</b>
        <span>{copy.email}</span>
      </span>
      <span className="esg-row-acts">
        <TogglePill
          label="Always CC"
          aria-label={"Always CC " + copy.email}
          checked={always}
          disabled={busy || !canSetAlwaysCc}
          onChange={onAlways}
        />
        <Button size="sm" aria-label={"Remove " + copy.email + " from this envelope"} onClick={onRemove}>
          Remove
        </Button>
      </span>
    </div>
  );
}
