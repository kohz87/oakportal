import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { removeFeeLineSchema } from "../schemas";

// Removes a fee line with a reason. Its open occurrences not yet earned (expected today or later, value not overridden) are
// cancelled; past-dated, billed and waived ones stay as they were.
export async function removeFeeLine(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "delete");
  const data = parseOrThrow(removeFeeLineSchema, input);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.clientServiceFeeLine.findFirst({ where: { id: data.id, deletedAt: null } });
    if (!before) throw new NotFoundError("Fee line not found.");
    const now = new Date();
    await tx.clientServiceFeeLine.update({
      where: { id: data.id },
      data: { isActive: false, deletedAt: now, deletedReason: data.reason },
    });
    const cancelled = await tx.billingOccurrence.updateMany({
      where: { feeLineId: data.id, status: "OPEN", valueOverridden: false, operativeExpectedDate: { gte: dayKeyToDbDate(singaporeDayKey(now)) } },
      data: { status: "CANCELLED", cancelledAt: now, cancelledById: ctx.userId, cancellationReason: data.reason },
    });
    await writeAudit(tx, ctx, {
      action: "FEE_LINE_REMOVED",
      resource: "billing",
      resourceId: data.id,
      summary: "Removed fee \"" + before.description + "\": " + data.reason,
      before: { isActive: true },
      after: { isActive: false, cancelledOccurrences: cancelled.count },
    });
  });
}
