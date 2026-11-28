import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { PermissionError } from "@/lib/errors";
import { ARCHIVE_PAUSE_SUFFIX } from "./archive-company-work";
import type { ScopedTx } from "../billing/scoped-tx";

// Resumes the services the archive paused, found through the audit row the archive wrote: a paused service is resumed only
// when its latest pause entry says the company was archived, so one a person paused (before or after) stays paused.
// Needs services:update when there is any to resume. Returns the ids resumed.
export async function resumeArchivedServices(tx: ScopedTx, ctx: Ctx, companyId: string): Promise<string[]> {
  const paused = await tx.clientService.findMany({ where: { companyId, status: "PAUSED", deletedAt: null }, select: { id: true, serviceName: true } });
  if (paused.length === 0) return [];
  const entries = await tx.auditLog.findMany({
    where: { action: "CLIENT_SERVICE_PAUSED", resource: "services", resourceId: { in: paused.map((service) => service.id) } },
    select: { resourceId: true, summary: true },
    orderBy: [{ at: "desc" }, { id: "desc" }],
  });
  const latest = new Map<string, string>();
  for (const entry of entries) if (entry.resourceId && !latest.has(entry.resourceId)) latest.set(entry.resourceId, entry.summary);
  const toResume = paused.filter((service) => latest.get(service.id)?.endsWith(ARCHIVE_PAUSE_SUFFIX));
  if (toResume.length === 0) return [];
  if (!(await hasPermission(ctx, "services", "update"))) {
    throw new PermissionError("This company's services were paused when it was archived. Restoring resumes them, which needs the services update permission.");
  }
  for (const service of toResume) {
    await tx.clientService.update({ where: { id: service.id }, data: { status: "ACTIVE" } });
    await writeAudit(tx, ctx, {
      action: "CLIENT_SERVICE_RESUMED",
      resource: "services",
      resourceId: service.id,
      summary: "Resumed " + service.serviceName + ": the company was restored",
      before: { status: "PAUSED" },
      after: { status: "ACTIVE" },
    });
  }
  return toResume.map((service) => service.id);
}
