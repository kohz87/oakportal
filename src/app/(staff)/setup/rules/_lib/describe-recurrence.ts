import { RECURRENCE_KIND_OPTIONS, type RecurrenceDraft } from "./recurrence-draft";

// A short label such as "Annually" or "Every 3 months".
export function describeRecurrence(draft: RecurrenceDraft): string {
  if (draft.kind === "CUSTOM") return "Every " + draft.interval + " months";
  return RECURRENCE_KIND_OPTIONS.find((option) => option.value === draft.kind)?.label ?? draft.kind;
}
