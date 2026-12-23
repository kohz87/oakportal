import type { WizardDocument, WizardField, WizardSigner } from "./wizard-types";

// The envelope document ids that have no signature field of a current signer on them. Initials and removed signers do not count,
// nor does a document that goes along to be read.
export function documentsWithoutSignature(
  documents: readonly WizardDocument[],
  signers: readonly WizardSigner[],
  fields: readonly WizardField[],
): Set<string> {
  const signerIds = new Set(signers.map((signer) => signer.id));
  const signed = new Set(
    fields
      .filter((field) => field.kind === "SIGNATURE" && signerIds.has(field.signerId))
      .map((field) => field.documentId),
  );
  return new Set(documents.filter((document) => !document.toRead).map((document) => document.envelopeDocumentId).filter((id) => !signed.has(id)));
}
