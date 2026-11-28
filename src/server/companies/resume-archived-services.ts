import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { PermissionError } from "@/lib/errors";
import { ARCHIVE_PAUSE_SUFFIX } from "./archive-company-work";
import { ENDED_PAUSE_SUFFIX } from "./terminal-company-status";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Resumes the services the archive paused, found through the audit row the archive wrote: a paused service is resumed only
// when its latest pause entry says the company was archived, so one a person paused (before or after) stays paused.
// Needs services:update when there is any to resume. Returns the ids resumed.
export async function resumeArchivedServices(
  tx: ScopedTx,
  ctx: Ctx,
  companyId: string,
  cause: "archived" | "ended" = "archived",
): Promise<string[]> {
  const suffix = cause === "ended" ? ENDED_PAUSE_SUFFIX : ARCHIVE_PAUSE_SUFFIX;
  const why = cause === "ended" ? "the company is live again" : "the company was restored";
  const paused = await tx.clientService.findMany({ where: { companyId, status: "PAUSED", deletedAt: null }, select: { id: true, serviceName: true } });
  if (paused.length === 0) return [];
  const entries = await tx.auditLog.findMany({
    where: { action: "CLIENT_SERVICE_PAUSED", resource: "services", resourceId: { in: paused.map((service) => service.id) } },
    select: { resourceId: true, summary: true },
    orderBy: [{ at: "desc" }, { id: "desc" }],
  });
  const latest = new Map<string, string>();
  for (const entry of entries) if (entry.resourceId && !latest.has(entry.resourceId)) latest.set(entry.resourceId, entry.summary);
  const toResume = paused.filter((service) => latest.get(service.id)?.endsWith(suffix));
  if (toResume.length === 0) return [];
  if (!(await hasPermission(ctx, "services", "update"))) {
    throw new PermissionError(
      cause === "ended"
        ? "This company's services were paused when it ended. Moving it back to live resumes them, which needs the services update permission."
        : "This company's services were paused when it was archived. Restoring it resumes them, which needs the services update permission.",
    );
  }
  for (const service of toResume) {
    await tx.clientService.update({ where: { id: service.id }, data: { status: "ACTIVE" } });
    await writeAudit(tx, ctx, {
      action: "CLIENT_SERVICE_RESUMED",
      resource: "services",
      resourceId: service.id,
      summary: "Resumed " + service.serviceName + ": " + why,
      before: { status: "PAUSED" },
      after: { status: "ACTIVE" },
    });
  }
  return toResume.map((service) => service.id);
}
