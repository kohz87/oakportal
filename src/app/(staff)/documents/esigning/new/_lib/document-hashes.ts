import type { WizardDocument } from "./wizard-types";

// The fingerprint of each document as this page shows it, by its id in the envelope: the server refuses a save or a send when one is another now.
export function documentHashes(documents: readonly WizardDocument[]): Record<string, string> {
  return Object.fromEntries(documents.map((document) => [document.envelopeDocumentId, document.hash]));
}
