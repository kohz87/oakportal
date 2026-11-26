import type { OutcomeKind } from "./outcome-kind";

const OUTCOME_LABEL: Record<OutcomeKind, string> = {
  COMPANY: "Company record",
  GENERATED_DOCUMENT: "Generated document",
  ESIGNING_ENVELOPE: "E-signing envelope",
};

// The name of the outcome shown in the complete-stage form.
export function outcomeLabel(kind: OutcomeKind): string {
  return OUTCOME_LABEL[kind];
}
