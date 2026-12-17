import { findSameSigner } from "./find-same-signer";
import { localId } from "./local-id";
import type { WizardSigner } from "./wizard-types";

export interface SignerInput {
  name: string;
  role: string;
  email: string;
  address: string;
  contactId: string | null;
  officerId: string | null;
  /** Every officer record of the person, so they are not added a second time under another post. */
  officerIds?: string[];
}

// Adds a signer. A person already in the list (see findSameSigner) is not added twice.
export function addSigner(signers: readonly WizardSigner[], input: SignerInput): WizardSigner[] {
  if (findSameSigner(signers, input)) return [...signers];
  return [
    ...signers,
    {
      id: localId(),
      name: input.name,
      role: input.role || "Signer",
      email: input.email,
      address: input.address,
      contactId: input.contactId,
      officerId: input.officerId,
      group: "A",
    },
  ];
}
