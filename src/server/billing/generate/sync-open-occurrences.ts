import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import type { ScopedTx } from "../scoped-tx";

// Open fixed-amount occurrences expected today or later follow their fee line's amount. Past-dated, billed, waived
// and value-overridden rows keep their amount; tiered rows are priced by their quantity. Returns how many rows changed.
export async function syncOpenOccurrenceAmounts(tx: ScopedTx): Promise<number> {
  const rows = await tx.billingOccurrence.findMany({
    where: { status: "OPEN", valueOverridden: false, operativeExpectedDate: { gte: dayKeyToDbDate(singaporeDayKey(new Date())) } },
    select: { id: true, feeLineId: true, operativeAmountCents: true },
  });
  if (rows.length === 0) return 0;
  const lines = await tx.clientServiceFeeLine.findMany({
    where: { id: { in: [...new Set(rows.map((row) => row.feeLineId))] } },
    select: { id: true, amountCents: true, tieredPricing: true },
  });
  const lineById = new Map(lines.map((line) => [line.id, line]));
  let changed = 0;
  for (const row of rows) {
    const line = lineById.get(row.feeLineId);
    if (!line || line.tieredPricing != null) continue;
    if (row.operativeAmountCents === line.amountCents) continue;
    await tx.billingOccurrence.update({
      where: { id: row.id },
      data: { baseAmountCents: line.amountCents, operativeAmountCents: line.amountCents },
    });
    changed += 1;
  }
  return changed;
}
