import { parseWholeNumber } from "./parse-whole-number";
import type { RecurrenceDraft } from "./recurrence-draft";

// The stored recurrence for a draft. Other kinds keep a non-default interval the rule already had,
// so saving never drops it.
export function buildRecurrence(draft: RecurrenceDraft): Record<string, unknown> {
  if (draft.kind === "ONE_TIME") return { schemaVersion: 1, kind: "ONE_TIME" };
  if (draft.kind === "CUSTOM") {
    return { schemaVersion: 1, kind: "CUSTOM", interval: parseWholeNumber(draft.interval, 1, 120) ?? 0, unit: "MONTH" };
  }
  const out: Record<string, unknown> = { schemaVersion: 1, kind: draft.kind };
  const interval = parseWholeNumber(draft.interval, 1, 12);
  if (interval !== null && interval !== 1) out.interval = interval;
  return out;
}
