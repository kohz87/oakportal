import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { deleteManualRateSchema } from "./schemas";

// Deletes a manual rate. MAS rates cannot be deleted through this screen.
export async function deleteManualRate(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { rateId } = parseOrThrow(deleteManualRateSchema, input);
  await requirePermission(ctx, "fx", "delete");
  assertPersonWrite(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.exchangeRate.findFirst({ where: { id: rateId } });
    if (!before) throw new NotFoundError("Rate not found.");
    if (before.rateType !== "MANUAL_RATE") throw new ValidationError("MAS rates cannot be deleted.");
    await tx.exchangeRate.delete({ where: { id: rateId } });
    await writeAudit(tx, ctx, {
      action: "EXCHANGE_RATE_DELETED",
      resource: "fx",
      resourceId: rateId,
      summary: "Deleted manual rate " + before.sourceCurrency + " to SGD",
      before: { sourceCurrency: before.sourceCurrency, rate: before.rate.toFixed(8), rateDayKey: before.rateDate.toISOString().slice(0, 10) },
    });
    return { id: rateId };
  });
}
