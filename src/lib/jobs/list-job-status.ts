import type { JobStatus } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { cronIntervalMs } from "./cron-interval-ms";
import { getRegisteredJobs } from "./get-registered-jobs";
import { jobLabel } from "./job-label";
import { PROBLEMS_PREFIX } from "./job-result";
import { judgeJobStatus, type JobHealth } from "./judge-job-status";
import { registerCoreJobs } from "./register-core-jobs";

export interface JobStatusRow {
  name: string;
  label: string;
  health: JobHealth;
  lastStartedAt: Date | null;
  lastStatus: JobStatus | null;
  detail: string | null;
}

// Each registered job with its last run and whether it is on time. JobRun is a global table, so this reads it with the raw client.
export async function listJobStatus(now: Date = new Date()): Promise<JobStatusRow[]> {
  registerCoreJobs();
  const first = await db.jobRun.findFirst({ orderBy: { startedAt: "asc" }, select: { startedAt: true } });
  return Promise.all(
    getRegisteredJobs().map(async (job) => {
      const last = await db.jobRun.findFirst({ where: { name: job.name }, orderBy: { startedAt: "desc" } });
      const health = judgeJobStatus({
        intervalMs: cronIntervalMs(job.cronExpr),
        last,
        firstRunAt: first?.startedAt ?? null,
        now,
      });
      return {
        name: job.name,
        label: jobLabel(job.name),
        health,
        lastStartedAt: last?.startedAt ?? null,
        lastStatus: last?.status ?? null,
        detail: last && (health === "failed" || health === "problems") ? (last.detail?.replace(PROBLEMS_PREFIX, "") ?? null) : null,
      };
    }),
  );
}
