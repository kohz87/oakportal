import { signersForDocument } from "./signers-for-document";
import type { WizardState } from "./wizard-types";

// True when every document has at least one signer, which the signer step needs before it can continue.
export function documentsCovered(state: Pick<WizardState, "documents" | "signers">): boolean {
  return state.documents.every((document) => signersForDocument(state.signers, document.envelopeDocumentId).length > 0);
}
