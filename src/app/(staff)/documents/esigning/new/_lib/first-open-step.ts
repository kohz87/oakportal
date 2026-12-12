import { signatureGaps } from "./signature-gaps";
import type { WizardState, WizardStepNumber } from "./wizard-types";

// The first step that still needs work, so a saved draft reopens where it was left. Step 3 is open while any signer or
// document still lacks a signature field.
export function firstOpenStep({ documents, signers, fields }: Pick<WizardState, "documents" | "signers" | "fields">): WizardStepNumber {
  if (documents.length === 0) return 1;
  if (signers.length === 0) return 2;
  if (signatureGaps(documents, signers, fields).length > 0) return 3;
  return 4;
}
