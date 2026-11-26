"use client";

import { EmptyState } from "@/components/ui";
import { signerColour } from "../_lib/signer-colour";
import type { GroupLetter, SigningOrderChoice, WizardSigner } from "../_lib/wizard-types";
import { SignerRow } from "./SignerRow";

export interface SignerListProps {
  signers: WizardSigner[];
  order: SigningOrderChoice;
  onGroup: (signerId: string, group: GroupLetter) => void;
  onMoveUp: (index: number) => void;
  onRemove: (signerId: string) => void;
}

// The signers in order. For groups, a heading starts each group. Colours match the field boxes on the page.
export function SignerList({ signers, order, onGroup, onMoveUp, onRemove }: SignerListProps) {
  if (signers.length === 0) {
    return <EmptyState title="Add signers from the company, Contacts, or by email" />;
  }
  return (
    <div className="list">
      {signers.map((signer, index) => {
        const startsGroup = order === "Groups" && (index === 0 || signers[index - 1].group !== signer.group);
        return (
          <div key={signer.id} className="esg-contents">
            {startsGroup ? (
              <div className="grp-h">{"Group " + signer.group + " · " + (index === 0 ? "signs first" : "after the group before")}</div>
            ) : null}
            <SignerRow
              signer={signer}
              index={index}
              colour={signerColour(index)}
              order={order}
              onGroup={(group) => onGroup(signer.id, group)}
              onMoveUp={() => onMoveUp(index)}
              onRemove={() => onRemove(signer.id)}
            />
          </div>
        );
      })}
    </div>
  );
}
