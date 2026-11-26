import type { OutcomeKind } from "./outcome-kind";

const OUTCOME_BY_ACTION: Record<string, OutcomeKind | undefined> = {
  COMPANY_PROFILE: "COMPANY",
  DOCUMENT_GENERATION: "GENERATED_DOCUMENT",
  ESIGNING: "ESIGNING_ENVELOPE",
};

// The outcome a stage type produces, or null for a manual stage.
export function outcomeForActionType(actionType: string): OutcomeKind | null {
  return OUTCOME_BY_ACTION[actionType] ?? null;
}
