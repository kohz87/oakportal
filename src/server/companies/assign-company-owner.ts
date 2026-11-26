import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assignCompanyOwnerSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Sets or clears the owner (a user) of a live company. Null clears the owner.
export async function assignCompanyOwner(ctx: Ctx, input: unknown) {
  const { companyId, ownerUserId } = parseOrThrow(assignCompanyOwnerSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: null } });
    if (!before) throw new NotFoundError("Company not found.");
    if (before.ownerUserId === ownerUserId) return toPlain(before);
    const after = await tx.company.update({ where: { id: companyId }, data: { ownerUserId } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_OWNER_CHANGED",
      resource: "companies",
      resourceId: companyId,
      summary: "Owner of " + after.name + " changed",
      before: auditJson({ ownerUserId: before.ownerUserId }),
      after: auditJson({ ownerUserId: after.ownerUserId }),
    });
    return toPlain(after);
  });
}
