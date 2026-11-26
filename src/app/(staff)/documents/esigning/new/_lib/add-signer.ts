import { localId } from "./local-id";
import type { WizardSigner } from "./wizard-types";

export interface SignerInput {
  name: string;
  role: string;
  email: string;
  address: string;
  contactId: string | null;
  officerId: string | null;
}

// Adds a signer who signs every document. A person already in the list (same contact, or same name) is not added twice.
export function addSigner(
  signers: readonly WizardSigner[],
  documentIds: readonly string[],
  input: SignerInput,
): WizardSigner[] {
  const already = signers.some(
    (signer) => (input.contactId !== null && signer.contactId === input.contactId) || signer.name === input.name,
  );
  if (already) return [...signers];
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
      documentIds: [...documentIds],
    },
  ];
}
