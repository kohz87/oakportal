import { currentProblems } from "./current-problems";
import { firstOpenStep } from "./first-open-step";
import type { WizardState, WizardStepNumber } from "./wizard-types";

/** unsignedBlocks: a signature block has nobody to sign it. guessed: a signature stands where it was guessed. */
export type OpenPlaces = { unsignedBlocks: boolean; guessed: boolean };

// The step an envelope that was made ready elsewhere opens at: the first that needs somebody, else the check before it is sent. Signers comes first for an email that is missing and for a
// signature block nobody signs, which that step names.
export function checkStep(state: Pick<WizardState, "documents" | "signers" | "fields" | "delivery">, { unsignedBlocks, guessed }: OpenPlaces, mailOff = false): WizardStepNumber {
  const open = firstOpenStep(state);
  if (open < 3) return open;
  if (unsignedBlocks || currentProblems([], state, mailOff).some((problem) => problem.recipientId)) return 2;
  return open === 3 || guessed ? 3 : 5;
}
