import type { PrismaClient } from "../../../src/generated/prisma/client";
import { makeSystemCtx } from "../../../src/lib/ctx/system-ctx";
import { assertWorkspaceWritable } from "../../../src/lib/db/assert-workspace-writable";
import { listActiveWorkspaceIds } from "../../../src/lib/workspace/list-active-workspace-ids";
import { DEADLINE_RECONCILE_GRANTS } from "../../../src/server/client-services/deadline-reconcile-grants";
import { applyServiceRegeneration } from "./apply-service-regeneration";
import { describeServiceRegeneration } from "./describe-service-regeneration";
import { listCompaniesWithoutService } from "./list-companies-without-service";
import type { RegenerationOptions, RegenerationReport } from "./regenerate-report-types";
import { writeRegenerateAudit } from "./write-regenerate-audit";

// Generates the missing deadlines of every active service in each workspace, through the same reconcile the daily job runs.
// A service with no rule rows gets its variant's rows first; deadlines the company already holds for the same filing are linked
// to the service instead of being made twice. Dry run (the default) reads only and reports what would change. Apply runs one
// reconcile transaction per service (a failing service is reported and the rest go on) and writes one audit row per workspace.
// Idempotent: a second run adds nothing. Closed, filed and waived deadlines are never changed and nothing is deleted; open deadlines
// follow the plan exactly as in the daily job (re-dated, or cancelled with a reason when no longer planned).
export async function regenerateDeadlines(db: PrismaClient, options: RegenerationOptions): Promise<RegenerationReport> {
  const report: RegenerationReport = {
    mode: options.apply ? "apply" : "dry-run",
    state: "plan",
    committedWorkspaceIds: [],
    servicesChecked: 0,
    companiesWithYearEndAndNoActiveService: { count: 0, ids: [] },
    totals: { rulesAttached: 0, created: 0, linked: 0, redated: 0, cancelled: 0, kept: 0 },
    services: [],
    failures: [],
  };
  if (options.workspaceId && !(await db.workspace.findUnique({ where: { id: options.workspaceId }, select: { id: true } }))) {
    throw new Error("Workspace " + options.workspaceId + " does not exist.");
  }
  const workspaceIds = options.workspaceId ? [options.workspaceId] : await listActiveWorkspaceIds();
  for (const workspaceId of workspaceIds) {
    if (options.apply) await assertWorkspaceWritable(workspaceId);
    // services:update is for attaching rule rows to a service that has none; the shared reconcile grants stay as they are.
    const ctx = makeSystemCtx(workspaceId, "Deadline regeneration", [...DEADLINE_RECONCILE_GRANTS, "services:update"]);
    const claimed = new Set<string>();
    const services = await db.clientService.findMany({
      where: { workspaceId, status: "ACTIVE", deletedAt: null, company: { deletedAt: null } },
      select: { id: true, serviceVariantId: true },
      orderBy: { id: "asc" },
    });
    const done = { services: services.length, rulesAttached: 0, created: 0, linked: 0, redated: 0, cancelled: 0, kept: 0, failed: 0 };
    for (const service of services) {
      try {
        const entry = options.apply
          ? await applyServiceRegeneration(ctx, service.id, service.serviceVariantId)
          : await describeServiceRegeneration(ctx, service.id, service.serviceVariantId, claimed);
        for (const id of entry.linkedIds) claimed.add(id);
        report.services.push(entry);
        for (const key of ["rulesAttached", "created", "linked", "redated", "cancelled", "kept"] as const) {
          report.totals[key] += entry[key];
          done[key] += entry[key];
        }
      } catch (err) {
        done.failed++;
        report.failures.push({ workspaceId, clientServiceId: service.id, code: err instanceof Error ? err.name : "UNKNOWN" });
      }
    }
    report.servicesChecked += services.length;
    const withoutService = await listCompaniesWithoutService(db, workspaceId);
    report.companiesWithYearEndAndNoActiveService.count += withoutService.length;
    report.companiesWithYearEndAndNoActiveService.ids.push(...withoutService);
    if (options.apply) {
      await writeRegenerateAudit(db, workspaceId, done);
      report.committedWorkspaceIds.push(workspaceId);
    }
    await options.writeReport(report);
  }
  if (options.apply) report.state = "committed";
  await options.writeReport(report);
  return report;
}
