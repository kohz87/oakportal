import { POSTPAID_GENERATION_PREFIX } from "../billing-constants";
import { hasCurrentGenerationKeys } from "./has-current-generation-keys";
import type { DuplicateGroup, DuplicateResolution } from "./duplicate-occurrence-types";

// Decides one group. Only a clean set is cancelled: every row open, none postpaid or overridden, the same date and amount,
// and exactly one row with the current generation keys, which is kept. Anything else (a billed or waived row among them,
// different dates or amounts, no or several current rows) is skipped with the first reason found, for a person to look at.
export function planDuplicateResolution(group: DuplicateGroup): DuplicateResolution {
  const rows = group.rows;
  const ids = rows.map((row) => row.id);
  const skip = (reason: Extract<DuplicateResolution, { action: "skip" }>["reason"]): DuplicateResolution => ({ action: "skip", reason, ids });
  if (rows.some((row) => row.status === "BILLED")) return skip("BESIDE_BILLED");
  if (rows.some((row) => row.status === "WAIVED")) return skip("BESIDE_WAIVED");
  if (rows.some((row) => row.generationKey.startsWith(POSTPAID_GENERATION_PREFIX))) return skip("POSTPAID");
  if (rows.some((row) => row.dateOverridden || row.valueOverridden)) return skip("OVERRIDDEN");
  if (new Set(rows.map((row) => row.dateKey)).size > 1) return skip("DIFFERENT_DATE");
  if (new Set(rows.map((row) => row.amountCents + row.currency)).size > 1) return skip("DIFFERENT_AMOUNT");
  const current = rows.filter(hasCurrentGenerationKeys);
  if (current.length === 0) return skip("NO_CURRENT_ROW");
  if (current.length > 1) return skip("MULTIPLE_CURRENT");
  const keep = current[0]!;
  return { action: "cancel", keepId: keep.id, cancelIds: ids.filter((id) => id !== keep.id) };
}
