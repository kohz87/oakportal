import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { ScopedTx } from "../scoped-tx";

// Open occurrences of a removed fee line or an ended service are cancelled, but only the ones not yet earned: expected today
// or later, and (for an ended service) after its end date. Past-dated rows are fees already earned and stay open. Billed,
// waived and value- or date-overridden rows are kept as they are. Returns how many rows were cancelled.
export async function cancelOrphanOccurrences(tx: ScopedTx): Promise<number> {
  const today = singaporeDayKey(new Date());
  const [lines, services] = await Promise.all([
    tx.clientServiceFeeLine.findMany({ where: { isActive: false }, select: { id: true } }),
    tx.clientService.findMany({
      where: { OR: [{ status: "ENDED" }, { deletedAt: { not: null } }] },
      select: { id: true, endDate: true },
    }),
  ]);
  if (lines.length === 0 && services.length === 0) return 0;
  const byCutoff = new Map<string, string[]>();
  for (const service of services) {
    const afterEnd = service.endDate ? shiftDayKey(storedDayKey(service.endDate), 1) : today;
    const cutoff = afterEnd > today ? afterEnd : today;
    byCutoff.set(cutoff, [...(byCutoff.get(cutoff) ?? []), service.id]);
  }
  const conditions = [
    { feeLineId: { in: lines.map((line) => line.id) }, operativeExpectedDate: { gte: dayKeyToDbDate(today) } },
    ...[...byCutoff].map(([cutoff, ids]) => ({ clientServiceId: { in: ids }, operativeExpectedDate: { gte: dayKeyToDbDate(cutoff) } })),
  ];
  const result = await tx.billingOccurrence.updateMany({
    where: { status: "OPEN", dateOverridden: false, valueOverridden: false, OR: conditions },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: "No longer billable: the fee line or service ended" },
  });
  return result.count;
}
