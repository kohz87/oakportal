import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertPersonCtx } from "../assert-person-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { updateFeeTemplateSchema } from "../schemas";
import { toFeeTemplateData } from "./to-fee-template-data";

// Changes a default fee. Existing fee lines copied from it are not changed; they are the engagement's own terms.
export async function updateFeeTemplate(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "catalog", "update");
  const data = parseOrThrow(updateFeeTemplateSchema, input);
  const fields = toFeeTemplateData({ ...data, tieredPricing: data.tieredPricing ?? null });
  await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.serviceVariantFeeTemplate.findFirst({ where: { id: data.id } });
    if (!before) throw new NotFoundError("Fee template not found.");
    await tx.serviceVariantFeeTemplate.update({ where: { id: data.id }, data: fields });
    await writeAudit(tx, ctx, {
      action: "FEE_TEMPLATE_UPDATED",
      resource: "catalog",
      resourceId: data.id,
      summary: "Updated default fee \"" + data.description + "\"",
      before: { description: before.description, billingTiming: before.billingTiming },
      after: { description: data.description, billingTiming: data.billingTiming },
    });
  });
}
