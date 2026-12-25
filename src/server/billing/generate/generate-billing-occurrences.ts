import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { generateBillingSchema } from "../schemas";
import { assertPersonCtx } from "../assert-person-ctx";
import { GENERATION_TRANSACTION_OPTIONS } from "../billing-limits";
import { cancelOrphanOccurrences } from "./cancel-orphan-occurrences";
import { cancelUnmatchedOccurrences } from "./cancel-unmatched-occurrences";
import { lockPostpaidBilling } from "./lock-postpaid-billing";
import { reopenPostpaidOccurrences } from "./reopen-postpaid-occurrences";
import { generatePostpaidOccurrences } from "./generate-postpaid-occurrences";
import { generatePrepaidOccurrences } from "./generate-prepaid-occurrences";
import { realignMatchedOccurrenceDates } from "./realign-matched-occurrence-dates";
import { syncOpenOccurrenceAmounts } from "./sync-open-occurrences";

export type GenerationCounts = { created: number; recalculated: number; cancelled: number; adopted: number };

// Makes the billing occurrences for every active fee line whose expected date falls between from and to, then
// moves rows to a changed schedule date, brings open amounts and currencies in line with their fee lines and cancels open
// rows that no longer belong (a replaced schedule, a removed line, an ended service). Safe to run again:
// a second run on the same data changes nothing. Billed and waived rows are never touched: a period whose only row
// (under other keys, from an earlier run or an import) is billed or waived gets no new row, and an open earlier row of a
// planned period is adopted (its keys are rewritten to the current ones) rather than repeated. Adopted rows, with their
// old keys, are recorded in the audit.
export async function generateBillingOccurrences(ctx: Ctx, input: unknown): Promise<GenerationCounts> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "create");
  const window = parseOrThrow(generateBillingSchema, input);
  if (window.from > window.to) throw new ValidationError("The window starts after it ends.");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await lockPostpaidBilling(tx, ctx.workspaceId);
    const prepaid = await generatePrepaidOccurrences(tx, ctx.workspaceId, window);
    const created = prepaid.created + (await generatePostpaidOccurrences(tx, ctx, window));
    const reopenedPostpaid = await reopenPostpaidOccurrences(tx);
    const realigned = reopenedPostpaid + (await realignMatchedOccurrenceDates(tx, prepaid.expected));
    const replaced = await cancelUnmatchedOccurrences(tx, prepaid.expected, window);
    const recalculated = realigned + (await syncOpenOccurrenceAmounts(tx));
    const cancelled = replaced + (await cancelOrphanOccurrences(tx));
    const adopted = prepaid.adopted.length;
    if (created + recalculated + cancelled + adopted > 0) {
      await writeAudit(tx, ctx, {
        action: "BILLING_OCCURRENCES_GENERATED",
        resource: "billing",
        summary: "Billing generated " + created + ", repriced " + recalculated + ", cancelled " + cancelled + ", adopted " + adopted,
        after: { from: window.from, to: window.to, created, recalculated, cancelled, adopted, adoptedRows: prepaid.adopted },
      });
    }
    return { created, recalculated, cancelled, adopted };
  }, GENERATION_TRANSACTION_OPTIONS);
}
