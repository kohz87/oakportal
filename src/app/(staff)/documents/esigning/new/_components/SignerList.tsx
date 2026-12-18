"use client";

import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui";
import { signerColour } from "../_lib/signer-colour";
import type { SignerEditContext } from "../_lib/signer-edit-context";
import type { GroupLetter, SigningOrderChoice, WizardSigner } from "../_lib/wizard-types";
import { SignerRow } from "./SignerRow";

export interface SignerListProps {
  signers: WizardSigner[];
  order: SigningOrderChoice;
  onGroup: (signerId: string, group: GroupLetter) => void;
  onMove: (index: number, by: -1 | 1) => void;
  onEdit: (signerId: string, patch: { name: string; email: string; contactId: string | null }) => void;
  edit: (signer: WizardSigner) => SignerEditContext;
  /** The other company a signer's email is kept for, if so. */
  emailCompany?: (signer: WizardSigner) => string | undefined;
  onRemove: (signerId: string) => void;
  onPending: (key: string, pending: boolean) => void;
  /** A signer's Pin button. */
  pin?: (signer: WizardSigner) => ReactNode;
}

// The signers in order. For groups, a heading starts each group. Colours match the field boxes on the page.
export function SignerList({ signers, order, onGroup, onMove, onEdit, edit, emailCompany, onRemove, onPending, pin }: SignerListProps) {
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
              count={signers.length}
              colour={signerColour(index)}
              order={order}
              others={signers.filter((other) => other.id !== signer.id)}
              onGroup={(group) => onGroup(signer.id, group)}
              onMove={(by) => onMove(index, by)}
              onEdit={(patch) => onEdit(signer.id, patch)}
              onRemove={() => onRemove(signer.id)}
              onPending={(pending) => onPending("edit:" + signer.id, pending)}
              edit={edit(signer)}
              emailCompany={emailCompany?.(signer)}
              pin={pin?.(signer)}
            />
          </div>
        );
      })}
    </div>
  );
}
