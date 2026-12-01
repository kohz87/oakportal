import type { OutcomeKind } from "./outcome-kind";

const RECORD_LABEL: Record<OutcomeKind, string> = {
  COMPANY: "Company",
  GENERATED_DOCUMENT: "Generated document",
  ESIGNING_ENVELOPE: "E-signing envelope",
};

// The label of the field that takes the linked record. An envelope that has to be typed (its list could not be loaded) is asked for by ID.
export function recordLabel(kind: OutcomeKind, typed = false): string {
  return kind === "ESIGNING_ENVELOPE" && typed ? "E-signing envelope ID" : RECORD_LABEL[kind];
}
