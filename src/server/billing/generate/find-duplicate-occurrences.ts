import type { ScopedTx } from "@/lib/db/scoped-types";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { findRepeatedPeriodKeys } from "./find-repeated-period-keys";
import { groupDuplicateOccurrences } from "./group-duplicate-occurrences";
import type { DuplicateGroup } from "./duplicate-occurrence-types";

// The live rows of every fee line and period that has more than one, whatever their status, date or amount. Read-only.
// Pass a workspace id when the client is not already scoped to one.
export async function findDuplicateOccurrences(db: Pick<ScopedTx, "billingOccurrence">, workspaceId?: string): Promise<DuplicateGroup[]> {
  const repeated = await findRepeatedPeriodKeys(db, workspaceId);
  if (repeated.length === 0) return [];
  const wanted = new Set(repeated.map((group) => group.feeLineId + "|" + group.billingPeriodKey));
  const rows = await db.billingOccurrence.findMany({
    where: {
      status: { not: "CANCELLED" },
      company: { deletedAt: null },
      feeLineId: { in: [...new Set(repeated.map((group) => group.feeLineId))] },
      ...(workspaceId ? { workspaceId } : {}),
    },
    select: {
      id: true,
      workspaceId: true,
      feeLineId: true,
      billingPeriodKey: true,
      generationKey: true,
      scheduleEntryKey: true,
      status: true,
      operativeExpectedDate: true,
      operativeAmountCents: true,
      operativeCurrency: true,
      dateOverridden: true,
      valueOverridden: true,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return groupDuplicateOccurrences(
    rows
      .filter((row) => wanted.has(row.feeLineId + "|" + row.billingPeriodKey))
      .map((row) => ({
        id: row.id,
        workspaceId: row.workspaceId,
        feeLineId: row.feeLineId,
        billingPeriodKey: row.billingPeriodKey,
        generationKey: row.generationKey,
        scheduleEntryKey: row.scheduleEntryKey,
        status: row.status,
        dateKey: storedDayKey(row.operativeExpectedDate),
        amountCents: row.operativeAmountCents.toString(),
        currency: row.operativeCurrency,
        dateOverridden: row.dateOverridden,
        valueOverridden: row.valueOverridden,
      })),
  );
}
