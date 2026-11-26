import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { parseAmountCents } from "../parse-amount-cents";
import { enterQuantitySchema } from "../schemas";
import { parseTieredPricing } from "../tiered/parse-tiered-pricing";
import { priceTieredQuantity } from "../tiered/price-tiered-quantity";
import { loadOccurrence } from "./load-occurrence";

// Enters the quantity for a tiered postpaid occurrence and prices it from the fee line's tiers.
export async function enterOccurrenceQuantity(ctx: Ctx, input: unknown): Promise<{ amountCents: number }> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(enterQuantitySchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await loadOccurrence(tx, data.id);
    if (before.status !== "OPEN") throw new ConflictError("Only an open occurrence can be priced.");
    const feeLine = await tx.clientServiceFeeLine.findFirst({ where: { id: before.feeLineId } });
    const pricing = parseTieredPricing(feeLine?.tieredPricing);
    if (!pricing) throw new ValidationError("This occurrence is not tiered.");
    const amountCents = parseAmountCents(priceTieredQuantity(pricing, data.quantity));
    await tx.billingOccurrence.update({
      where: { id: data.id },
      data: { quantity: data.quantity, baseAmountCents: amountCents, operativeAmountCents: amountCents, valueOverridden: false },
    });
    await writeAudit(tx, ctx, {
      action: "BILLING_OCCURRENCE_QUANTITY_ENTERED",
      resource: "billing",
      resourceId: data.id,
      summary: "Entered quantity " + data.quantity + " for a tiered billing occurrence",
      before: { quantity: before.quantity?.toString() ?? null, amountCents: Number(before.operativeAmountCents) },
      after: { quantity: data.quantity, amountCents: Number(amountCents) },
    });
    return { amountCents: Number(amountCents) };
  });
}
