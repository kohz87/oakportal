import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { inverseRateScaled } from "./inverse-rate-scaled";
import { rateTextToScaled } from "./rate-text-to-scaled";
import { scaledToRateText } from "./scaled-to-rate-text";
import { updateManualRateSchema } from "./schemas";
import { toRateDto, type ExchangeRateDto } from "./to-rate-dto";

// Changes a manual rate. MAS rates are never edited: add a manual rate for the same day instead.
export async function updateManualRate(ctx: Ctx, input: unknown): Promise<ExchangeRateDto> {
  const { rateId, ...patch } = parseOrThrow(updateManualRateSchema, input);
  await requirePermission(ctx, "fx", "update");
  assertPersonWrite(ctx);
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const before = await tx.exchangeRate.findFirst({ where: { id: rateId } });
      if (!before) throw new NotFoundError("Rate not found.");
      if (before.rateType !== "MANUAL_RATE") {
        throw new ValidationError("MAS rates cannot be edited. Add a manual rate for the same day instead.");
      }
      const rateText = patch.rate ?? before.rate.toFixed(8);
      const rateScaled = rateTextToScaled(rateText);
      const after = await tx.exchangeRate.update({
        where: { id: rateId },
        data: {
          rate: scaledToRateText(rateScaled),
          inverseRate: scaledToRateText(inverseRateScaled(rateScaled)),
          ...(patch.rateDate ? { rateDate: dayKeyToDbDate(patch.rateDate) } : {}),
          ...(patch.reason !== undefined ? { manualReason: patch.reason } : {}),
        },
      });
      await writeAudit(tx, ctx, {
        action: "EXCHANGE_RATE_UPDATED",
        resource: "fx",
        resourceId: rateId,
        summary: "Updated manual rate " + after.sourceCurrency + " to SGD",
        before: { rate: before.rate.toFixed(8), rateDayKey: before.rateDate.toISOString().slice(0, 10), reason: before.manualReason },
        after: { rate: after.rate.toFixed(8), rateDayKey: after.rateDate.toISOString().slice(0, 10), reason: after.manualReason },
      });
      return toRateDto(after);
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A manual rate for this currency and date already exists.", { rateDate: ["A manual rate for this currency and date already exists."] });
    }
    throw err;
  }
}
