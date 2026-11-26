import type { WizardField, WizardSigner } from "./wizard-types";

// Ticks or unticks a signer for one document. Unticking also removes that signer's fields on the document.
export function toggleSignerDocument(
  signers: readonly WizardSigner[],
  fields: readonly WizardField[],
  documentId: string,
  signerId: string,
  checked: boolean,
): { signers: WizardSigner[]; fields: WizardField[] } {
  const nextSigners = signers.map((signer) => {
    if (signer.id !== signerId) return signer;
    const without = signer.documentIds.filter((id) => id !== documentId);
    return { ...signer, documentIds: checked ? [...without, documentId] : without };
  });
  const nextFields = checked
    ? [...fields]
    : fields.filter((field) => !(field.documentId === documentId && field.signerId === signerId));
  return { signers: nextSigners, fields: nextFields };
}
