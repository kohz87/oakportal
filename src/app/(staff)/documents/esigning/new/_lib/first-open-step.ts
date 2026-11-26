import type { EnvelopeViewData } from "./envelope-view-data";
import type { WizardStepNumber } from "./wizard-types";

// The first step that still needs work, so a saved draft reopens where it was left.
export function firstOpenStep(view: EnvelopeViewData): WizardStepNumber {
  const signers = view.recipients.filter((recipient) => recipient.type === "SIGNER");
  if (view.documents.length === 0) return 1;
  if (signers.length === 0) return 2;
  if (view.fields.length === 0) return 3;
  return 4;
}
