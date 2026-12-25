import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { feeAuditValues } from "../fee-audit-values";
import { keepUntouchedFeeFields } from "../keep-untouched-fee-fields";
import { updateFeeLineSchema } from "../schemas";
import { toFeeLineData } from "./to-fee-line-data";

// Changes a fee line. What the edit does not send stays as stored (its currency above all). Open occurrences pick up a new amount on the next generation run.
export async function updateFeeLine(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(updateFeeLineSchema, input);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.clientServiceFeeLine.findFirst({ where: { id: data.id, deletedAt: null } });
    if (!before) throw new NotFoundError("Fee line not found.");
    const kept = keepUntouchedFeeFields(before, data);
    const fields = { ...toFeeLineData({ ...data, ...kept, tieredPricing: data.tieredPricing ?? null }), ...kept };
    await tx.clientServiceFeeLine.update({ where: { id: data.id }, data: fields });
    await writeAudit(tx, ctx, {
      action: "FEE_LINE_UPDATED",
      resource: "billing",
      resourceId: data.id,
      summary: "Updated fee \"" + data.description + "\"",
      before: feeAuditValues(before),
      after: feeAuditValues(fields),
    });
  });
}
