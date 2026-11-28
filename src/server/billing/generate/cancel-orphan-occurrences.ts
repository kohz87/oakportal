import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { POSTPAID_GENERATION_PREFIX } from "../billing-constants";
import { ORPHAN_REASON, PAUSED_REASON } from "./cancellation-reasons";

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
  if (lines.length === 0 && services.length === 0 && !(await tx.clientService.count({ where: { status: "PAUSED" } }))) return 0;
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
  const where = { status: "OPEN" as const, dateOverridden: false, valueOverridden: false };
  const result = await tx.billingOccurrence.updateMany({
    where: { ...where, OR: conditions },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: ORPHAN_REASON },
  });
  // A paused service raises no new fees: its open rows dated today or later are cancelled and come back when it resumes.
  const paused = await tx.clientService.findMany({ where: { status: "PAUSED", deletedAt: null }, select: { id: true } });
  if (paused.length === 0) return result.count;
  const pausedResult = await tx.billingOccurrence.updateMany({
    where: {
      ...where,
      clientServiceId: { in: paused.map((service) => service.id) },
      operativeExpectedDate: { gte: dayKeyToDbDate(today) },
      // Postpaid rows follow their filing (an earned fee stays earned), so a pause leaves them be.
      NOT: { generationKey: { startsWith: POSTPAID_GENERATION_PREFIX } },
    },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: PAUSED_REASON },
  });
  return result.count + pausedResult.count;
}
