import type { WizardField, WizardSigner, WizardDocument } from "./wizard-types";
import { signersForDocument } from "./signers-for-document";
import { stripExtension } from "./strip-extension";

// One line per signer and document where the signer has no signature field, for the amber warning.
export function signatureGaps(
  documents: readonly WizardDocument[],
  signers: readonly WizardSigner[],
  fields: readonly WizardField[],
): string[] {
  const gaps: string[] = [];
  for (const document of documents) {
    for (const signer of signersForDocument(signers, document.envelopeDocumentId)) {
      const signed = fields.some(
        (field) =>
          field.documentId === document.envelopeDocumentId && field.signerId === signer.id && field.kind === "SIGNATURE",
      );
      if (!signed) {
        gaps.push(signer.name.split(" ")[0] + " in " + stripExtension(document.name).slice(0, 24));
      }
    }
  }
  return gaps;
}
