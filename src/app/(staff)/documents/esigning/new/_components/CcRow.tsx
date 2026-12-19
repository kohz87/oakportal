import { InfoTip, TogglePill } from "@/components/ui";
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

// One person copied on this envelope: name in bold with the email under it, a × to remove them, and a small Always CC switch with a tip.
export function CcRow({ copy, always, busy, canSetAlwaysCc, onAlways, onRemove }: CcRowProps) {
  return (
    <div className="esg-cc-row">
      <div className="esg-cc-top">
        <span className="a">
          <b>{copy.name}</b>
          <span>{copy.email}</span>
        </span>
        <button type="button" className="esg-x" aria-label={"Remove " + copy.email + " from this envelope"} onClick={onRemove}>
          ×
        </button>
      </div>
      <div className="esg-cc-sub">
        <TogglePill label="Always CC" aria-label={"Always CC " + copy.email} checked={always} disabled={busy || !canSetAlwaysCc} onChange={onAlways} />
        <InfoTip label="About Always CC">
          {canSetAlwaysCc
            ? "Adds this person to every new envelope, for the whole workspace. Switch it off to stop."
            : "Only people who can change workspace settings can set Always CC."}
        </InfoTip>
      </div>
    </div>
  );
}
