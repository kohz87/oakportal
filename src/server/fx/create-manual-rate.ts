import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { inverseRateScaled } from "./inverse-rate-scaled";
import { rateTextToScaled } from "./rate-text-to-scaled";
import { scaledToRateText } from "./scaled-to-rate-text";
import { createManualRateSchema } from "./schemas";
import { toRateDto, type ExchangeRateDto } from "./to-rate-dto";

// Adds a manual rate to SGD for one currency and day. One manual rate per currency and day.
export async function createManualRate(ctx: Ctx, input: unknown): Promise<ExchangeRateDto> {
  const data = parseOrThrow(createManualRateSchema, input);
  await requirePermission(ctx, "fx", "create");
  assertPersonWrite(ctx);
  const rateScaled = rateTextToScaled(data.rate);
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const row = await tx.exchangeRate.create({
        data: {
          workspaceId: ctx.workspaceId,
          sourceCurrency: data.sourceCurrency,
          targetCurrency: "SGD",
          rate: scaledToRateText(rateScaled),
          inverseRate: scaledToRateText(inverseRateScaled(rateScaled)),
          rateDate: dayKeyToDbDate(data.rateDate),
          rateType: "MANUAL_RATE",
          isManualOverride: true,
          manualReason: data.reason ?? null,
          createdById: ctx.userId,
        },
      });
      await writeAudit(tx, ctx, {
        action: "EXCHANGE_RATE_CREATED",
        resource: "fx",
        resourceId: row.id,
        summary: "Added manual rate " + row.sourceCurrency + " to SGD for " + data.rateDate,
        after: { sourceCurrency: row.sourceCurrency, rate: data.rate, rateDate: data.rateDate, reason: data.reason ?? null },
      });
      return toRateDto(row);
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A manual rate for this currency and date already exists. Edit that rate instead.", { rateDate: ["A manual rate for this currency and date already exists. Edit that rate instead."] });
    }
    throw err;
  }
}
