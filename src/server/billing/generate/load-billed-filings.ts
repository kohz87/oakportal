import type { ScopedTx } from "@/lib/db/scoped-types";
import { POSTPAID_GENERATION_PREFIX } from "../billing-constants";
import { billedFilingKey } from "./billed-filing-key";

// Which services already have a bill for which filing: the ids of the services by billedFilingKey. A bill that is open, billed or waived counts, whatever
// has become of its service or fee line since; a cancelled one does not.
export async function loadBilledFilings(tx: ScopedTx): Promise<Map<string, Set<string>>> {
  const lines = await tx.clientServiceFeeLine.findMany({ where: { postpaidTrigger: { not: null } }, select: { id: true, postpaidTrigger: true } });
  const triggerOf = new Map(lines.map((line) => [line.id, line.postpaidTrigger]));
  const bills = await tx.billingOccurrence.findMany({
    where: { status: { not: "CANCELLED" }, generationKey: { startsWith: POSTPAID_GENERATION_PREFIX } },
    select: { companyId: true, clientServiceId: true, feeLineId: true, billingPeriodKey: true },
  });
  const billed = new Map<string, Set<string>>();
  for (const bill of bills) {
    const key = billedFilingKey(bill.companyId, triggerOf.get(bill.feeLineId) ?? null, bill.billingPeriodKey);
    billed.set(key, (billed.get(key) ?? new Set()).add(bill.clientServiceId));
  }
  return billed;
}
