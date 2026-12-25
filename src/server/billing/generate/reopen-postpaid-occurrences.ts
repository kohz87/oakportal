import { POSTPAID_GENERATION_PREFIX } from "../billing-constants";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { billedFilingKey } from "./billed-filing-key";
import { NOT_REQUIRED_REASON, ORPHAN_REASON } from "./cancellation-reasons";
import { claimFiling } from "./claim-filing";
import { loadBilledFilings } from "./load-billed-filings";

// A postpaid row the generator cancelled (its fee line was deactivated, or its service was marked billing not required)
// is set back to open once the line is active again and the service needs billing, unless another service has billed that filing meanwhile. Postpaid rows
// follow their filing, so they are matched by the line, not by a schedule. Rows a person cancelled (cancelledById set) never come back.
// Pass a service id to look at one service only. Call lockPostpaidBilling first. Returns how many rows were reopened.
export async function reopenPostpaidOccurrences(tx: ScopedTx, clientServiceId?: string): Promise<number> {
  const rows = await tx.billingOccurrence.findMany({
    where: {
      status: "CANCELLED",
      cancelledById: null,
      cancellationReason: { in: [ORPHAN_REASON, NOT_REQUIRED_REASON] },
      generationKey: { startsWith: POSTPAID_GENERATION_PREFIX },
      ...(clientServiceId ? { clientServiceId } : {}),
      feeLine: { isActive: true, deletedAt: null, isIncluded: false, billingTiming: "POSTPAID" },
      clientService: { status: "ACTIVE", deletedAt: null, billingDisposition: { not: "NOT_REQUIRED" }, company: { deletedAt: null } },
    },
    select: { id: true, companyId: true, clientServiceId: true, feeLineId: true, billingPeriodKey: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  if (rows.length === 0) return 0;
  const billed = await loadBilledFilings(tx);
  const lines = await tx.clientServiceFeeLine.findMany({ where: { id: { in: [...new Set(rows.map((row) => row.feeLineId))] } }, select: { id: true, postpaidTrigger: true } });
  const triggerOf = new Map(lines.map((line) => [line.id, line.postpaidTrigger]));
  const mine = rows.filter((row) => claimFiling(billed, billedFilingKey(row.companyId, triggerOf.get(row.feeLineId) ?? null, row.billingPeriodKey), row.clientServiceId));
  const result = await tx.billingOccurrence.updateMany({
    where: { id: { in: mine.map((row) => row.id) }, status: "CANCELLED" },
    data: { status: "OPEN", cancelledAt: null, cancelledById: null, cancellationReason: null },
  });
  return result.count;
}
