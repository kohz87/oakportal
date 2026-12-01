import { restoreField } from "./restore-field";
import { signersForDocument } from "./signers-for-document";
import type { WizardField, WizardState } from "./wizard-types";

export type RestorePatch = Pick<WizardState, "fields" | "documentIndex" | "page" | "selectedFieldKey">;

// The Undo after Delete, worked out from the CURRENT wizard state: the field goes back where it was and the view moves to
// it. Nothing comes back (null) when the person has left step 3, or its document or signer has gone since.
export function restoreDeletedField(state: WizardState, field: WizardField, index: number): RestorePatch | null {
  if (state.step !== 3) return null;
  const documentIndex = state.documents.findIndex((doc) => doc.envelopeDocumentId === field.documentId);
  if (documentIndex < 0) return null;
  if (!signersForDocument(state.signers, field.documentId).some((signer) => signer.id === field.signerId)) return null;
  return { fields: restoreField(state.fields, field, index), documentIndex, page: field.page, selectedFieldKey: field.key };
}
