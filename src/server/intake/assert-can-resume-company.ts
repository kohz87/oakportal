import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { ENDED_PAUSE_SUFFIX, isTerminalCompanyStatus } from "@/server/companies/terminal-company-status";
import { buildCompanyProfilePatch } from "./appliers/build-company-profile-patch";
import type { FieldForApply } from "./appliers/intake-applier";

// When accepted fields move a struck off / dissolved company back to a live status, updateCompany resumes the services paused
// when it ended, which needs services:update. Checked before any applier runs so the whole item is refused with a plain
// message instead of other fields applying and only the profile failing. Mirrors resumeArchivedServices (read-only).
export async function assertCanResumeCompany(ctx: Ctx, companyId: string | null, accepted: readonly FieldForApply[]): Promise<void> {
  if (!companyId) return;
  const status = buildCompanyProfilePatch(accepted).status;
  if (typeof status !== "string" || isTerminalCompanyStatus(status)) return;
  const scoped = getScopedDb(ctx);
  const company = await scoped.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { status: true } });
  if (!company || !isTerminalCompanyStatus(company.status)) return;
  const paused = await scoped.clientService.findMany({ where: { companyId, status: "PAUSED", deletedAt: null }, select: { id: true } });
  if (paused.length === 0) return;
  const entries = await scoped.auditLog.findMany({
    where: { action: "CLIENT_SERVICE_PAUSED", resource: "services", resourceId: { in: paused.map((service) => service.id) } },
    select: { resourceId: true, summary: true },
    orderBy: [{ at: "desc" }, { id: "desc" }],
  });
  const latest = new Map<string, string>();
  for (const entry of entries) if (entry.resourceId && !latest.has(entry.resourceId)) latest.set(entry.resourceId, entry.summary);
  const anyToResume = [...latest.values()].some((summary) => summary.endsWith(ENDED_PAUSE_SUFFIX));
  if (anyToResume && !(await hasPermission(ctx, "services", "update"))) {
    throw new PermissionError("Nothing was applied. Moving this company back to live resumes the services paused when it ended, which needs the services update permission.");
  }
}
