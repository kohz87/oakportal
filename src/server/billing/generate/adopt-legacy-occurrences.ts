import { POSTPAID_GENERATION_PREFIX, PREPAID_SCHEDULE_ENTRY_KEY, SCHEDULE_GENERATION_PREFIX } from "../billing-constants";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { SYSTEM_CANCELLATION_REASONS } from "./cancellation-reasons";
import { hasCurrentGenerationKeys } from "./has-current-generation-keys";

export type AdoptedOccurrence = { id: string; oldGenerationKey: string; oldScheduleEntryKey: string };
export type AdoptionResult = {
  adopted: AdoptedOccurrence[];
  // "feeLineId|billingPeriodKey" of periods that must get no new row, because an earlier row already stands for them.
  blocked: Set<string>;
};

// A scheduled period can already have a row made by an earlier run or an import, under other generation keys. The unique
// key cannot see it, so a plain insert would add a second row for the same fee. Before inserting, each planned period is
// looked at, ignoring periods that already have a current-key row (those are skipped by the unique key):
// - exactly one live row, and it is open: its keys are rewritten to the current ones (adopted); nothing else changes.
// - exactly one live row, and it is billed or waived: left untouched and the period is blocked, so it is not billed twice.
// - more than one live row: ambiguous, so nothing is adopted and the period is blocked. The repeated-row check shows it.
// - only cancelled rows: the oldest one the generator itself cancelled (a system reason, no person) is adopted, and the
//   reopen step brings it back when the schedule expects it. A period whose rows a person cancelled, or that carry another
//   reason, gets a new row as before, so it is still billed.
// Postpaid rows are never looked at. Returns the adopted rows (with their old keys, for the audit) and the blocked periods.
export async function adoptLegacyOccurrences(tx: ScopedTx, planned: { feeLineId: string; billingPeriodKey: string }[]): Promise<AdoptionResult> {
  const result: AdoptionResult = { adopted: [], blocked: new Set() };
  if (planned.length === 0) return result;
  const wanted = new Set(planned.map((entry) => entry.feeLineId + "|" + entry.billingPeriodKey));
  const rows = await tx.billingOccurrence.findMany({
    where: {
      feeLineId: { in: [...new Set(planned.map((entry) => entry.feeLineId))] },
      billingPeriodKey: { in: [...new Set(planned.map((entry) => entry.billingPeriodKey))] },
      NOT: { generationKey: { startsWith: POSTPAID_GENERATION_PREFIX } },
    },
    select: {
      id: true, feeLineId: true, billingPeriodKey: true, generationKey: true, scheduleEntryKey: true, status: true,
      cancellationReason: true, cancelledById: true,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const byPeriod = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = row.feeLineId + "|" + row.billingPeriodKey;
    if (wanted.has(key)) byPeriod.set(key, [...(byPeriod.get(key) ?? []), row]);
  }
  for (const [key, group] of byPeriod) {
    if (group.some(hasCurrentGenerationKeys)) continue;
    const live = group.filter((row) => row.status !== "CANCELLED");
    let pick: (typeof rows)[number] | undefined;
    if (live.length > 1) {
      result.blocked.add(key);
      continue;
    }
    if (live.length === 1) {
      pick = live[0]!;
      if (pick.status !== "OPEN") {
        result.blocked.add(key);
        continue;
      }
    } else {
      pick = group.find((row) => row.cancelledById === null && row.cancellationReason !== null && SYSTEM_CANCELLATION_REASONS.includes(row.cancellationReason));
    }
    if (!pick) continue;
    await tx.billingOccurrence.update({
      where: { id: pick.id },
      data: { generationKey: SCHEDULE_GENERATION_PREFIX + pick.feeLineId, scheduleEntryKey: PREPAID_SCHEDULE_ENTRY_KEY },
    });
    result.adopted.push({ id: pick.id, oldGenerationKey: pick.generationKey, oldScheduleEntryKey: pick.scheduleEntryKey });
  }
  return result;
}
