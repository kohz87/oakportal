"use client";

import { Card } from "@/components/ui";
import { DAY_MS } from "@/lib/time/ms-constants";
import { DOWNLOAD_TTL_MS } from "@/server/esigning/public/download-ttl";
import type { WizardCopyRecipient, WizardDelivery } from "../_lib/wizard-types";
import { ToggleRow } from "./ToggleRow";

export interface CompletionCardProps {
  delivery: WizardDelivery;
  copyTo: WizardCopyRecipient[];
  folder: string;
  /** SharePoint is switched on in the Microsoft 365 connector. */
  sharePointOn: boolean;
  onChange: (patch: Partial<WizardDelivery>) => void;
}

// What happens when everyone has signed: copies, CC, the certificate, and SharePoint filing (shown as it is: on or off for the whole workspace, not per envelope).
export function CompletionCard({ delivery, copyTo, folder, sharePointOn, onChange }: CompletionCardProps) {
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
        label="Include certificate download link for signers"
        detail={
          delivery.notifySignersOnCompletion
            ? "In each signer's completion email; works for " + Math.round(DOWNLOAD_TTL_MS / DAY_MS) + " days. Signers only: people in CC get the public check page."
            : "Not sent while signer copies are off."
        }
        onChange={(attachCertificate) => onChange({ attachCertificate })}
      />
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
