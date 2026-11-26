"use client";

import { Button } from "@/components/ui";
import { colourVar } from "./colour-var";
import { initialsOf } from "../_lib/initials-of";
import type { GroupLetter, WizardSigner } from "../_lib/wizard-types";
import type { SigningOrderChoice } from "../_lib/wizard-types";

export interface SignerRowProps {
  signer: WizardSigner;
  index: number;
  colour: string;
  order: SigningOrderChoice;
  onGroup: (group: GroupLetter) => void;
  onMoveUp: () => void;
  onRemove: () => void;
}

// One signer in the order list: number or initials, name, role, email, and the order controls.
export function SignerRow({ signer, index, colour, order, onGroup, onMoveUp, onRemove }: SignerRowProps) {
  const badge = order === "Sequential" ? String(index + 1) : initialsOf(signer.name);
  return (
    <div className="li sgr">
      <span className="esg-signer-head">
        <span className="sgn-n" style={colourVar(colour)}>
          {badge}
        </span>
        <span className="a">
          <b>{signer.name + " · " + signer.role}</b>
          <span>{(signer.email || "No email · will get a link") + (signer.address ? " · " + signer.address : "")}</span>
        </span>
      </span>
      <span className="acts">
        {order === "Groups" ? (
          <select
            className="input grp-sel"
            aria-label={"Group for " + signer.name}
            value={signer.group}
            onChange={(event) => onGroup(event.currentTarget.value as GroupLetter)}
          >
            {(["A", "B", "C", "D"] as const).map((group) => (
              <option key={group} value={group}>
                {"Group " + group}
              </option>
            ))}
          </select>
        ) : null}
        {order === "Sequential" && index > 0 ? (
          <Button size="sm" onClick={onMoveUp}>
            Move up
          </Button>
        ) : null}
        <Button size="sm" onClick={onRemove}>
          Remove
        </Button>
      </span>
    </div>
  );
}
