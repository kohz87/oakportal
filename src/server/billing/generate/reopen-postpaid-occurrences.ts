import { POSTPAID_GENERATION_PREFIX } from "../billing-constants";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { NOT_REQUIRED_REASON, ORPHAN_REASON } from "./cancellation-reasons";

// A postpaid row the generator cancelled (its fee line was deactivated, or its service was marked billing not required)
// is set back to open once the line is active again and the service needs billing. Postpaid rows follow their filing, so
// they are matched by the line, not by a schedule. Rows a person cancelled (cancelledById set) never come back.
// Pass a service id to look at one service only. Returns how many rows were reopened.
export async function reopenPostpaidOccurrences(tx: ScopedTx, clientServiceId?: string): Promise<number> {
  const result = await tx.billingOccurrence.updateMany({
    where: {
      status: "CANCELLED",
      cancelledById: null,
      cancellationReason: { in: [ORPHAN_REASON, NOT_REQUIRED_REASON] },
      generationKey: { startsWith: POSTPAID_GENERATION_PREFIX },
      ...(clientServiceId ? { clientServiceId } : {}),
      feeLine: { isActive: true, deletedAt: null, isIncluded: false, billingTiming: "POSTPAID" },
      clientService: { status: "ACTIVE", deletedAt: null, billingDisposition: { not: "NOT_REQUIRED" }, company: { deletedAt: null } },
    },
    data: { status: "OPEN", cancelledAt: null, cancelledById: null, cancellationReason: null },
  });
  return result.count;
}
