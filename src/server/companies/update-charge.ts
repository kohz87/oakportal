import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { assertContactExists } from "./assert-contact-exists";
import { updateChargeSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Changes a charge, including discharge. The company's active charge count is refreshed in the same transaction.
export async function updateCharge(ctx: Ctx, input: unknown) {
  const { companyId, chargeId, ...patch } = parseOrThrow(updateChargeSchema, input);
  await requirePermission(ctx, "companies", "update");
  await assertContactExists(ctx, patch.chargeHolderId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    const before = await tx.companyCharge.findFirst({ where: { id: chargeId, companyId } });
    if (!before) throw new NotFoundError("Charge not found.");
    const after = await tx.companyCharge.update({ where: { id: chargeId }, data: patch });
    const activeChargeCount = await tx.companyCharge.count({ where: { companyId, isFullyDischarged: false } });
    await tx.company.update({
      where: { id: companyId },
      data: { activeChargeCount, hasCharges: activeChargeCount > 0 },
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_CHARGE_UPDATED",
      resource: "companies",
      resourceId: companyId,
      summary: "Updated charge in favour of " + after.chargeHolderName,
      before: auditJson(before),
      after: auditJson(after),
    });
    return toPlain(after);
  });
}
