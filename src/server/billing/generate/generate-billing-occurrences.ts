import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { generateBillingSchema } from "../schemas";
import { assertPersonCtx } from "../assert-person-ctx";
import { cancelOrphanOccurrences } from "./cancel-orphan-occurrences";
import { generatePostpaidOccurrences } from "./generate-postpaid-occurrences";
import { generatePrepaidOccurrences } from "./generate-prepaid-occurrences";
import { syncOpenOccurrenceAmounts } from "./sync-open-occurrences";

export type GenerationCounts = { created: number; recalculated: number; cancelled: number };

// Makes the billing occurrences for every active fee line whose expected date falls between from and to, then
// brings open amounts in line with their fee lines and cancels open rows that no longer belong. Safe to run again:
// a second run on the same data changes nothing. Billed and waived rows are never touched.
export async function generateBillingOccurrences(ctx: Ctx, input: unknown): Promise<GenerationCounts> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "create");
  const window = parseOrThrow(generateBillingSchema, input);
  if (window.from > window.to) throw new ValidationError("The window starts after it ends.");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const created = (await generatePrepaidOccurrences(tx, ctx.workspaceId, window)) + (await generatePostpaidOccurrences(tx, ctx.workspaceId, window));
    const recalculated = await syncOpenOccurrenceAmounts(tx);
    const cancelled = await cancelOrphanOccurrences(tx);
    if (created + recalculated + cancelled > 0) {
      await writeAudit(tx, ctx, {
        action: "BILLING_OCCURRENCES_GENERATED",
        resource: "billing",
        summary: "Billing generated " + created + ", repriced " + recalculated + ", cancelled " + cancelled,
        after: { from: window.from, to: window.to, created, recalculated, cancelled },
      });
    }
    return { created, recalculated, cancelled };
  });
}
