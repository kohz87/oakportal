import type { WizardField, WizardSigner, WizardDocument } from "./wizard-types";
import { stripExtension } from "./strip-extension";

// What still needs a signature, one sentence each: every signer with no signature field anywhere, then every document with none
// that does not go along to be read.
export function signatureGaps(
  documents: readonly WizardDocument[],
  signers: readonly WizardSigner[],
  fields: readonly WizardField[],
): string[] {
  const signerIds = new Set(signers.map((signer) => signer.id));
  const signatures = fields.filter((field) => field.kind === "SIGNATURE" && signerIds.has(field.signerId));
  return [
    ...signers
      .filter((signer) => !signatures.some((field) => field.signerId === signer.id))
      .map((signer) => signer.name + " needs a signature field."),
    ...documents
      .filter((document) => !document.toRead && !signatures.some((field) => field.documentId === document.envelopeDocumentId))
      .map((document) => stripExtension(document.name) + " needs a signature field."),
  ];
}
