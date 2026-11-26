import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getCompanySchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Clears deletedAt on a soft-deleted company.
export async function restoreCompany(ctx: Ctx, input: unknown) {
  const { companyId } = parseOrThrow(getCompanySchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("Deleted company not found.");
    const after = await tx.company.update({
      where: { id: companyId },
      data: { deletedAt: null, deletedReason: null },
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_RESTORED",
      resource: "companies",
      resourceId: companyId,
      summary: "Restored company " + after.name,
      before: auditJson({ deletedAt: before.deletedAt, deletedReason: before.deletedReason }),
      after: auditJson({ deletedAt: null, deletedReason: null }),
    });
    return toPlain(after);
  });
}
