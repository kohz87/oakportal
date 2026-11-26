import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertPersonCtx } from "../assert-person-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createFeeTemplateSchema } from "../schemas";
import { toFeeTemplateData } from "./to-fee-template-data";

// Adds a default fee to a catalog variant. Catalog permission governs it; fee templates are not agent writes.
export async function createFeeTemplate(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "catalog", "create");
  const data = parseOrThrow(createFeeTemplateSchema, input);
  const fields = toFeeTemplateData({ ...data, tieredPricing: data.tieredPricing ?? null });
  return getScopedDb(ctx).$transaction(async (tx) => {
    const variant = await tx.serviceVariant.findFirst({ where: { id: data.variantId, deletedAt: null }, select: { id: true, name: true } });
    if (!variant) throw new NotFoundError("Service variant not found.");
    const row = await tx.serviceVariantFeeTemplate.create({ data: { ...fields, workspaceId: ctx.workspaceId, variantId: data.variantId } });
    await writeAudit(tx, ctx, {
      action: "FEE_TEMPLATE_CREATED",
      resource: "catalog",
      resourceId: row.id,
      summary: "Added default fee \"" + data.description + "\" to " + variant.name,
      after: { description: data.description, billingTiming: data.billingTiming, billingFrequency: data.billingFrequency },
    });
    return { id: row.id };
  });
}
