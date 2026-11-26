import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertPersonCtx } from "../assert-person-ctx";

// Removes a default fee from a variant. Fee lines already copied to engagements are kept.
export async function deleteFeeTemplate(ctx: Ctx, id: string): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "catalog", "delete");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.serviceVariantFeeTemplate.findFirst({ where: { id } });
    if (!before) throw new NotFoundError("Fee template not found.");
    await tx.serviceVariantFeeTemplate.delete({ where: { id } });
    await writeAudit(tx, ctx, {
      action: "FEE_TEMPLATE_DELETED",
      resource: "catalog",
      resourceId: id,
      summary: "Removed default fee \"" + before.description + "\"",
      before: { description: before.description },
    });
  });
}
