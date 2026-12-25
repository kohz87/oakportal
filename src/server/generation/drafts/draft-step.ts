import type { WizardDraftState } from "./schemas";

// The step a saved draft was left at, of the three there are now: the documents, the companies, filling in. One saved from 23 to 25 December 2026 counts two, with both choices on the first (it
// has its documents, so it opens at the companies), and sending as a third. An older one counts four, with the last two on filling in.
export function draftStep({ step, steps }: Pick<WizardDraftState, "step" | "steps">): 1 | 2 | 3 {
  const now = steps === 2 ? step + 1 : step;
  return now <= 1 ? 1 : now === 2 ? 2 : 3;
}
