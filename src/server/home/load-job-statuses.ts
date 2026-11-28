import type { Ctx } from "@/lib/ctx/types";
import { isSchedulerEnabled } from "@/lib/jobs/scheduler-status";
import { listJobStatus, type JobStatusRow } from "@/lib/jobs/list-job-status";
import { hasPermission } from "@/lib/permissions/has-permission";

// The scheduled jobs and their last runs, for Admins (connectors:update) only. Nothing when the scheduler is off.
export async function loadJobStatuses(ctx: Ctx): Promise<JobStatusRow[]> {
  if (!isSchedulerEnabled()) return [];
  if (!(await hasPermission(ctx, "connectors", "update"))) return [];
  return listJobStatus();
}
