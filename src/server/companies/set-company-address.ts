import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { setCompanyAddressSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Sets the current address of one type. The previous current address of that type is kept as history.
export async function setCompanyAddress(ctx: Ctx, input: unknown) {
  const { companyId, addressType, effectiveFrom, ...parts } = parseOrThrow(setCompanyAddressSchema, input);
  await requirePermission(ctx, "companies", "update");
  const fullAddress = [
    parts.block,
    parts.streetName,
    parts.buildingName,
    parts.level && parts.unit ? "#" + parts.level + "-" + parts.unit : null,
    "Singapore " + parts.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const previous = await tx.companyAddress.findFirst({ where: { companyId, addressType, isCurrent: true } });
    if (previous) {
      await tx.companyAddress.update({
        where: { id: previous.id },
        data: { isCurrent: false, effectiveTo: effectiveFrom ?? new Date() },
      });
    }
    const row = await tx.companyAddress.create({
      data: {
        ...parts,
        addressType,
        effectiveFrom,
        fullAddress,
        isCurrent: true,
        companyId,
        workspaceId: ctx.workspaceId,
      },
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_ADDRESS_SET",
      resource: "companies",
      resourceId: companyId,
      summary: "Set " + addressType + " address",
      before: previous ? auditJson(previous) : undefined,
      after: auditJson(row),
    });
    return toPlain(row);
  });
}
