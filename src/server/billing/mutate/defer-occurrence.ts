import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { deferOccurrenceSchema } from "../schemas";
import { loadOccurrence } from "./load-occurrence";

// Moves the expected date of an open occurrence. The calculated date is kept; the reason is kept too.
export async function deferOccurrence(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(deferOccurrenceSchema, input);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await loadOccurrence(tx, data.id);
    if (before.status !== "OPEN") throw new ConflictError("Only an open occurrence can be deferred.");
    // A defer moves the date later: the same day or an earlier one is not a defer.
    const current = storedDayKey(before.operativeExpectedDate);
    if (data.date <= current) {
      const message = "Choose a date after the current expected date.";
      throw new ValidationError(message, { date: [message] });
    }
    await tx.billingOccurrence.update({
      where: { id: data.id },
      data: {
        operativeExpectedDate: dayKeyToDbDate(data.date),
        dateOverridden: true,
        dateOverrideReason: data.reason,
        dateOverriddenAt: new Date(),
        dateOverriddenById: ctx.userId,
      },
    });
    await writeAudit(tx, ctx, {
      action: "BILLING_OCCURRENCE_DEFERRED",
      resource: "billing",
      resourceId: data.id,
      summary: "Deferred a billing occurrence to " + data.date + ": " + data.reason,
      before: { expectedDate: storedDayKey(before.operativeExpectedDate) },
      after: { expectedDate: data.date, reason: data.reason },
    });
  });
}
