import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getCompanySchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";
import { resumeArchivedServices } from "./resume-archived-services";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";

// Clears deletedAt on a soft-deleted company and resumes the services its archive paused (and only those).
export async function restoreCompany(ctx: Ctx, input: unknown) {
  const { companyId } = parseOrThrow(getCompanySchema, input);
  await requirePermission(ctx, "companies", "update");
  const { company, resumed } = await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("Deleted company not found.");
    const after = await tx.company.update({
      where: { id: companyId },
      data: { deletedAt: null, deletedReason: null },
    });
    const resumed = await resumeArchivedServices(tx, ctx, companyId);
    await writeAudit(tx, ctx, {
      action: "COMPANY_RESTORED",
      resource: "companies",
      resourceId: companyId,
      summary: "Restored company " + after.name + (resumed.length > 0 ? " (resumed " + resumed.length + " service(s))" : ""),
      before: auditJson({ deletedAt: before.deletedAt, deletedReason: before.deletedReason }),
      after: auditJson({ deletedAt: null, deletedReason: null }),
    });
    return { company: toPlain(after), resumed };
  });
  for (const id of resumed) await triggerDeadlineReconcile(ctx.workspaceId, { clientServiceId: id });
  return { ...company, servicesResumed: resumed.length };
}
