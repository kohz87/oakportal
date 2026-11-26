import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertContactExists } from "./assert-contact-exists";
import { addChargeSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Registers a charge over a company's assets. activeChargeCount and hasCharges are refreshed in the same transaction.
export async function addCharge(ctx: Ctx, input: unknown) {
  const { companyId, ...fields } = parseOrThrow(addChargeSchema, input);
  await requirePermission(ctx, "companies", "create");
  await assertContactExists(ctx, fields.chargeHolderId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const row = await tx.companyCharge.create({ data: { ...fields, companyId, workspaceId: ctx.workspaceId } });
    const activeChargeCount = await tx.companyCharge.count({ where: { companyId, isFullyDischarged: false } });
    await tx.company.update({
      where: { id: companyId },
      data: { activeChargeCount, hasCharges: activeChargeCount > 0 },
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_CHARGE_ADDED",
      resource: "companies",
      resourceId: companyId,
      summary: "Added charge in favour of " + row.chargeHolderName,
      after: auditJson(row),
    });
    return toPlain(row);
  });
}
