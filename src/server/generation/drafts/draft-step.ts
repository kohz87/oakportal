import type { WizardDraftState } from "./schemas";

// The step a saved draft was left at. One saved before 23 December 2026 counts four: its first two are now the first, its last two the second.
export function draftStep({ step, steps }: Pick<WizardDraftState, "step" | "steps">): 1 | 2 {
  return (steps === 2 ? step : Math.ceil(step / 2)) >= 2 ? 2 : 1;
}
