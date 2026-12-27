import { signatureGaps } from "./signature-gaps";
import type { WizardState, WizardStepNumber } from "./wizard-types";

// What the one wizard nav shows for the current step: the Back target, the primary button's words, and why Next is off (null when it is on).
// Step 5 is never off for problems: the server lists them when the envelope is sent.
export function wizardNavFor(
  state: WizardState,
  busy: boolean,
  // Email is not set up: whatever was chosen, what comes out is links.
  mailOff = false,
  // shortLabel is what the primary button says on a phone.
): { back: WizardStepNumber | null; primaryLabel: string; shortLabel: string; reason: string | null } {
  const back = state.step === 1 ? null : ((state.step - 1) as WizardStepNumber);
  if (state.step === 5) {
    const count = state.signers.length;
    if (mailOff) return { back, primaryLabel: "Get the links to send yourself", shortLabel: "Get the links", reason: busy ? "Wait until this has finished" : null };
    const primaryLabel = state.delivery.method === "link" ? "Create signing links" : "Send to " + count + " signer" + (count === 1 ? "" : "s");
    const shortLabel = state.delivery.method === "link" ? "Signing links" : "Send";
    return { back, primaryLabel, shortLabel, reason: busy ? "Wait until this has finished" : null };
  }
  const labels = ["Next: signers", "Next: place fields", "Next: delivery and rules", "Next: review"];
  const primaryLabel = labels[state.step - 1];
  let reason: string | null = null;
  if (state.step === 1 && state.documents.length === 0) reason = "Add at least one document.";
  if (state.step === 2 && state.signers.length === 0) reason = "Add at least one signer.";
  if (state.step === 3) {
    const gaps = signatureGaps(state.documents, state.signers, state.fields);
    if (gaps.length > 0) {
      // The card lists them all; the bar names the first and counts the rest.
      reason = gaps[0] + (gaps.length > 1 ? " " + (gaps.length - 1) + " more after that." : "");
    }
  }
  if (busy) reason = "Wait until this has finished";
  return { back, primaryLabel, shortLabel: "Next", reason };
}
