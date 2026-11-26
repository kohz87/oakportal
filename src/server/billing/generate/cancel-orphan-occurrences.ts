import type { ScopedTx } from "../scoped-tx";

// Open occurrences whose fee line was removed or whose service has ended are cancelled. Billed, waived and
// date-overridden rows are kept as they are. Returns how many rows were cancelled.
export async function cancelOrphanOccurrences(tx: ScopedTx): Promise<number> {
  const [lines, services] = await Promise.all([
    tx.clientServiceFeeLine.findMany({ where: { isActive: false }, select: { id: true } }),
    tx.clientService.findMany({
      where: { OR: [{ status: "ENDED" }, { deletedAt: { not: null } }] },
      select: { id: true },
    }),
  ]);
  if (lines.length === 0 && services.length === 0) return 0;
  const result = await tx.billingOccurrence.updateMany({
    where: {
      status: "OPEN",
      dateOverridden: false,
      OR: [
        { feeLineId: { in: lines.map((line) => line.id) } },
        { clientServiceId: { in: services.map((service) => service.id) } },
      ],
    },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: "No longer billable: the fee line or service ended" },
  });
  return result.count;
}
