import type { OutcomeKind } from "./outcome-kind";

const RECORD_LABEL: Record<OutcomeKind, string> = {
  COMPANY: "Company",
  GENERATED_DOCUMENT: "Generated document ID",
  ESIGNING_ENVELOPE: "E-signing envelope ID",
};

// The label of the field that takes the linked record.
export function recordLabel(kind: OutcomeKind): string {
  return RECORD_LABEL[kind];
}
