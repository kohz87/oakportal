import { documentsCovered } from "./documents-covered";
import { signatureGaps } from "./signature-gaps";
import type { WizardState, WizardStepNumber } from "./wizard-types";

// Steps can be reached in order. Documents come first, then signers (each document needs one), then fields, then delivery.
export function canOpenStep(state: WizardState, step: WizardStepNumber): boolean {
  if (step === 1) return true;
  if (state.documents.length === 0) return false;
  if (step === 2) return true;
  if (state.signers.length === 0 || !documentsCovered(state)) return false;
  if (step === 3) return true;
  return signatureGaps(state.documents, state.signers, state.fields).length === 0;
}
