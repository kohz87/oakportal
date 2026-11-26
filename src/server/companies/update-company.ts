import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { updateCompanySchema } from "./schemas";
import { auditJson } from "./audit-json";
import { pickFields } from "./pick-fields";
import { toPlain } from "./to-plain";

// Changes profile fields only. Stage, owner and deletion have their own services. UEN is not editable.
export async function updateCompany(ctx: Ctx, input: unknown) {
  const { companyId, ...patch } = parseOrThrow(updateCompanySchema, input);
  await requirePermission(ctx, "companies", "update");
  const keys = Object.keys(patch);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: null } });
    if (!before) throw new NotFoundError("Company not found.");
    if (keys.length === 0) return toPlain(before);
    const after = await tx.company.update({ where: { id: companyId }, data: patch });
    await writeAudit(tx, ctx, {
      action: "COMPANY_UPDATED",
      resource: "companies",
      resourceId: companyId,
      summary: "Updated profile of " + after.name,
      before: auditJson(pickFields(before, keys)),
      after: auditJson(pickFields(after, keys)),
    });
    return toPlain(after);
  });
}
