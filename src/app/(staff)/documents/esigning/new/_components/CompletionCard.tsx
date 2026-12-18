"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { WizardCopyRecipient, WizardDelivery } from "../_lib/wizard-types";
import { ToggleRow } from "./ToggleRow";

export interface CompletionCardProps {
  delivery: WizardDelivery;
  copyTo: WizardCopyRecipient[];
  folder: string;
  /** SharePoint is switched on in the Microsoft 365 connector. */
  sharePointOn: boolean;
  onChange: (patch: Partial<WizardDelivery>) => void;
  /** The list of people in CC, shown under the CC switch. */
  cc: ReactNode;
}

// What happens when everyone has signed: copies (each carries the certificate), CC, and SharePoint filing (shown as it is: on or off for the whole workspace, not per envelope).
export function CompletionCard({ delivery, copyTo, folder, sharePointOn, onChange, cc }: CompletionCardProps) {
  // The names are listed under the switch, so its line only counts them.
  const ccCount = copyTo.length === 0 ? "Nobody is in CC yet." : countNoun(copyTo.length, "person", "people") + " in CC";
  // Only the people whose copy is switched on; the sender always gets one.
  const others = [delivery.notifySignersOnCompletion ? "signers" : null, delivery.copyCcOnCompletion && copyTo.length > 0 ? "people in CC" : null].filter(Boolean);
  const recipients = others.length > 0 ? others.join(", ") + " and you" : "you";
  return (
    <Card title="When everyone has signed">
      <p className="foot-note">
        Signed documents, with the certificate of completion at the end, are attached for {recipients}. Files too large to attach are sent as download links.
      </p>
      <ToggleRow
        checked={delivery.notifySignersOnCompletion}
        label="Send each signer their signed copies"
        detail="Each person only gets the documents they are allowed to see"
        onChange={(notifySignersOnCompletion) => onChange({ notifySignersOnCompletion })}
      />
      <ToggleRow
        checked={delivery.copyCcOnCompletion}
        label="Send a copy to CC"
        detail={ccCount}
        onChange={(copyCcOnCompletion) => onChange({ copyCcOnCompletion })}
      />
      {cc}
      <ToggleRow
        checked={sharePointOn}
        disabled
        label="Also file the signed copies in SharePoint"
        detail={
          sharePointOn
            ? "Every completed envelope is filed while SharePoint is switched on; the vault copy is kept either way. Folder: " + folder
            : "SharePoint is switched off (Setup › Connectors › Microsoft 365). Signed copies stay in the vault."
        }
        onChange={() => undefined}
      />
    </Card>
  );
}
