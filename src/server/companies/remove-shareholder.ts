import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { removeShareholderSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { withoutIdSecrets } from "./without-id-secrets";

// Deletes a shareholding row. The audit entry keeps the removed row (without ID number secrets).
export async function removeShareholder(ctx: Ctx, input: unknown) {
  const { companyId, shareholderId } = parseOrThrow(removeShareholderSchema, input);
  await requirePermission(ctx, "companies", "delete");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    const before = await tx.companyShareholder.findFirst({ where: { id: shareholderId, companyId } });
    if (!before) throw new NotFoundError("Shareholder not found.");
    await tx.companyShareholder.delete({ where: { id: shareholderId } });
    const currentShareholderCount = await tx.companyShareholder.count({ where: { companyId, isCurrent: true } });
    await tx.company.update({ where: { id: companyId }, data: { currentShareholderCount } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_SHAREHOLDER_REMOVED",
      resource: "companies",
      resourceId: companyId,
      summary: "Removed shareholder " + before.name,
      before: auditJson(withoutIdSecrets(before)),
    });
    return { id: shareholderId, removed: true };
  });
}
