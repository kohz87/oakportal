"use client";

import { Card } from "@/components/ui";
import type { WizardCopyRecipient, WizardDelivery } from "../_lib/wizard-types";
import { ToggleRow } from "./ToggleRow";

export interface CompletionCardProps {
  delivery: WizardDelivery;
  copyTo: WizardCopyRecipient[];
  folder: string;
  onChange: (patch: Partial<WizardDelivery>) => void;
}

// What happens when everyone has signed: copies, CC, the certificate, and SharePoint filing.
export function CompletionCard({ delivery, copyTo, folder, onChange }: CompletionCardProps) {
  const ccNames = copyTo.map((copy) => copy.name).join(", ") || "No one in CC";
  return (
    <Card title="When everyone has signed">
      <ToggleRow
        checked={delivery.notifySignersOnCompletion}
        label="Send each signer their signed copies"
        detail="Each person only gets the documents they are allowed to see"
        onChange={(notifySignersOnCompletion) => onChange({ notifySignersOnCompletion })}
      />
      <ToggleRow
        checked={delivery.copyCcOnCompletion}
        label="Send a copy to CC"
        detail={ccNames}
        onChange={(copyCcOnCompletion) => onChange({ copyCcOnCompletion })}
      />
      <ToggleRow
        checked={delivery.attachCertificate}
        label="Attach the completion certificate"
        detail="Anyone can check it on the public certificate page"
        onChange={(attachCertificate) => onChange({ attachCertificate })}
      />
      <ToggleRow
        checked={delivery.saveToSharePoint}
        label="Save to SharePoint"
        detail={delivery.saveToSharePoint ? "Oaktree SharePoint › " + folder : undefined}
        onChange={(saveToSharePoint) => onChange({ saveToSharePoint })}
      />
    </Card>
  );
}
