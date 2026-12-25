import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { softDeleteCompanySchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";
import { archiveCompanyWork } from "./archive-company-work";
import { assertNoEnvelopesOut } from "./assert-no-envelopes-out";

// Hides a company by setting deletedAt. Nothing is removed; restoreCompany reverses it. In the same transaction its open
// document requests are cancelled and its active services paused, so no reminders, billing or deadlines carry on for it. Refused while an envelope of it is
// out for signing.
export async function softDeleteCompany(ctx: Ctx, input: unknown) {
  const { companyId, reason } = parseOrThrow(softDeleteCompanySchema, input);
  await requirePermission(ctx, "companies", "delete");
  return getScopedDb(ctx).$transaction(async (tx) => {
    // Held before the envelopes are looked at: a send holds the same row, so one of the two always sees the other.
    await tx.$queryRaw`SELECT "id" FROM "Company" WHERE "id" = ${companyId} AND "workspaceId" = ${ctx.workspaceId} FOR NO KEY UPDATE`;
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: null } });
    if (!before) throw new NotFoundError("Company not found.");
    await assertNoEnvelopesOut(tx, ctx, companyId);
    const stopped = await archiveCompanyWork(tx, ctx, companyId);
    const after = await tx.company.update({
      where: { id: companyId },
      data: { deletedAt: new Date(), deletedReason: reason ?? null },
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_DELETED",
      resource: "companies",
      resourceId: companyId,
      summary:
        "Deleted company " + after.name + (stopped.requestsCancelled + stopped.servicesPaused > 0 ? " (cancelled " + stopped.requestsCancelled + " open request(s), paused " + stopped.servicesPaused + " service(s))" : ""),
      before: auditJson({ deletedAt: before.deletedAt }),
      after: auditJson({ deletedAt: after.deletedAt, deletedReason: after.deletedReason }),
    });
    return toPlain(after);
  });
}
