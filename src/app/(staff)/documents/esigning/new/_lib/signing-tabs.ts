import type { DocumentTab } from "@/components/ui/document-tab-types";
import { documentsWithoutSignature } from "./documents-without-signature";
import type { WizardDocument, WizardField, WizardSigner } from "./wizard-types";

// The tabs of "Place fields": orange until the document has a signature field, then green. One that goes along to be read needs none.
export function signingTabs(documents: readonly WizardDocument[], signers: readonly WizardSigner[], fields: readonly WizardField[]): DocumentTab[] {
  const without = documentsWithoutSignature(documents, signers, fields);
  return documents.map(({ envelopeDocumentId: id, name, toRead }) =>
    toRead ? { id, name, state: "none", note: "To read" } : without.has(id) ? { id, name, state: "todo", note: "No signature field yet" } : { id, name, state: "done", note: "Signature placed" },
  );
}
