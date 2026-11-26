import type { WizardState } from "./wizard-types";

// Puts the saved recipient ids into the wizard. The service returns them in the order sent: signers, then CC copies.
export function applySavedRecipientIds(
  state: WizardState,
  savedIds: readonly string[],
): Pick<WizardState, "signers" | "copyTo" | "fields" | "activeSignerId"> {
  const idMap: Record<string, string> = {};
  const signerIds = state.signers.map((signer, index) => savedIds[index] ?? signer.id);
  const copyIds = state.copyTo.map((copy, index) => savedIds[state.signers.length + index] ?? copy.id);
  state.signers.forEach((signer, index) => (idMap[signer.id] = signerIds[index]));
  state.copyTo.forEach((copy, index) => (idMap[copy.id] = copyIds[index]));
  const signers = state.signers.map((signer, index) => ({ ...signer, id: signerIds[index] }));
  const copyTo = state.copyTo.map((copy, index) => ({ ...copy, id: copyIds[index] }));
  const fields = state.fields.map((field) => ({ ...field, signerId: idMap[field.signerId] ?? field.signerId }));
  const active = state.activeSignerId ? (idMap[state.activeSignerId] ?? state.activeSignerId) : null;
  return { signers, copyTo, fields, activeSignerId: active };
}
