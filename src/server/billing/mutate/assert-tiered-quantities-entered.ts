import { ValidationError } from "@/lib/errors";
import type { ScopedTx } from "@/lib/db/scoped-types";

// A tiered occurrence is priced by its quantity; billing it before the quantity is entered would bill it at zero.
export async function assertTieredQuantitiesEntered(tx: ScopedTx, ids: string[]): Promise<void> {
  const unpriced = await tx.billingOccurrence.findMany({
    where: { id: { in: ids }, status: "OPEN", quantity: null },
    select: { feeLineId: true },
  });
  if (unpriced.length === 0) return;
  const lines = await tx.clientServiceFeeLine.findMany({
    where: { id: { in: [...new Set(unpriced.map((row) => row.feeLineId))] } },
    select: { id: true, tieredPricing: true },
  });
  const tiered = new Set(lines.filter((line) => line.tieredPricing != null).map((line) => line.id));
  const count = unpriced.filter((row) => tiered.has(row.feeLineId)).length;
  if (count === 0) return;
  const message = "Enter the quantity first for " + count + " tiered occurrence" + (count === 1 ? "" : "s") + ".";
  throw new ValidationError(message, { ids: [message] });
}
