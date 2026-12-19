import type { ReactNode } from "react";
import { Icon, SectionLabel } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { WizardDelivery } from "../_lib/wizard-types";
import { ToggleRow } from "./ToggleRow";

export interface EmailDeliverySectionProps {
  delivery: WizardDelivery;
  /** How many people are in CC. */
  copyCount: number;
  onChange: (patch: Partial<WizardDelivery>) => void;
  /** The sender has a usable address, so the completion mail to them is sent. */
  senderMailed: boolean;
  /** Download links are available (a public base URL is set), so large files can be sent as links. */
  linksOn: boolean;
  /** The CC list, shown under its switch when it is on or has people in it. */
  cc: ReactNode;
}

// The email part of the completion card: the signers' and CC switches, the CC list, and the line about what every copy holds.
export function EmailDeliverySection({ delivery, copyCount, senderMailed, linksOn, onChange, cc }: EmailDeliverySectionProps) {
  return (
    <div className="stack">
      <SectionLabel>Email delivery</SectionLabel>
      <ToggleRow
        checked={delivery.notifySignersOnCompletion}
        label="Send signed copies to signers"
        detail="Each signer receives only the documents they are allowed to see."
        onChange={(notifySignersOnCompletion) => onChange({ notifySignersOnCompletion })}
      />
      <ToggleRow
        checked={delivery.copyCcOnCompletion}
        label="Send a copy to CC"
        detail={copyCount === 0 ? "No recipients yet" : countNoun(copyCount, "recipient", "recipients")}
        onChange={(copyCcOnCompletion) => onChange({ copyCcOnCompletion })}
      />
      {delivery.copyCcOnCompletion || copyCount > 0 ? cc : null}
      <p className="esg-info">
        <Icon name="info" size={16} />
        Signed copies include the certificate of completion. {linksOn ? "Large files are delivered via download links." : null}{senderMailed ? " You always get a copy as the sender." : ""}
      </p>
    </div>
  );
}
