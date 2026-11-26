import type { WizardSigner } from "./wizard-types";

// The signers who sign one document, in the order they were added.
export function signersForDocument(signers: readonly WizardSigner[], documentId: string): WizardSigner[] {
  return signers.filter((signer) => signer.documentIds.includes(documentId));
}
