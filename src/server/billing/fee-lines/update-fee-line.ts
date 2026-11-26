import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { updateFeeLineSchema } from "../schemas";
import { toFeeLineData } from "./to-fee-line-data";

// Changes a fee line. Open occurrences pick up a new amount on the next generation run.
export async function updateFeeLine(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(updateFeeLineSchema, input);
  const fields = toFeeLineData({ ...data, tieredPricing: data.tieredPricing ?? null });
  await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.clientServiceFeeLine.findFirst({ where: { id: data.id, deletedAt: null } });
    if (!before) throw new NotFoundError("Fee line not found.");
    await tx.clientServiceFeeLine.update({ where: { id: data.id }, data: fields });
    await writeAudit(tx, ctx, {
      action: "FEE_LINE_UPDATED",
      resource: "billing",
      resourceId: data.id,
      summary: "Updated fee \"" + data.description + "\"",
      before: { amount: String(before.amountCents), billingTiming: before.billingTiming },
      after: { amount: String(fields.amountCents), billingTiming: data.billingTiming },
    });
  });
}
