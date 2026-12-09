import type { Ctx } from "@/lib/ctx/types";
import { isSchedulerEnabled } from "@/lib/jobs/scheduler-status";
import { readMailStatus } from "@/lib/mail/mail-status";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { hasPermission } from "@/lib/permissions/has-permission";
import { buildJobNotices } from "./build-job-notices";
import { buildSystemNotices, type SystemNotice } from "./build-system-notices";
import { loadJobStatuses } from "./load-job-statuses";

// Mail, scheduler and job notices for Admins only (people who can change connectors). Everyone else gets none.
export async function loadSystemNotices(ctx: Ctx): Promise<SystemNotice[]> {
  if (!(await hasPermission(ctx, "connectors", "update"))) return [];
  // A wrong MAIL_MODE stays a notice; otherwise the notice follows this workspace's real transport (Microsoft 365 sending counts as on).
  const status = readMailStatus();
  const transport = status === "invalid" ? null : await resolveMailTransport(ctx).catch(() => null);
  const mailMode = transport?.kind === "graph" ? "graph" : status;
  const notices = buildSystemNotices({ mailMode, schedulerOn: isSchedulerEnabled() });
  // A job-health read that fails must not hide the mail and scheduler notices.
  const jobs = await loadJobStatuses(ctx).catch(() => []);
  return [...notices, ...buildJobNotices(jobs)];
}
