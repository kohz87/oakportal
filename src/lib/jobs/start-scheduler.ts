import { schedule } from "node-cron";
import { logger } from "@/lib/log/logger";
import { registerCoreJobs } from "./register-core-jobs";
import { getRegisteredJobs } from "./registry";
import { runJob } from "./run-job";
import { sweepStaleRuns } from "./sweep-stale-runs";

export const SCHEDULER_TIME_ZONE = "Asia/Singapore";

let started = false;

// Schedules every registered job with node-cron. Does nothing unless SCHEDULER_ENABLED=true.
// Call once at server startup.
// Marks stale RUNNING rows failed once, registers the core jobs, then schedules them.
export function startScheduler(): ReturnType<typeof schedule>[] {
  if (process.env.SCHEDULER_ENABLED !== "true") {
    logger.info("scheduler disabled");
    return [];
  }
  if (started) return [];
  started = true;
  void sweepStaleRuns()
    .then((count) => {
      if (count > 0) logger.warn("marked stale job runs failed", { count });
    })
    .catch((err: unknown) => logger.error("stale run sweep failed", { error: String(err) }));
  registerCoreJobs();
  return getRegisteredJobs().map((job) =>
    schedule(
      job.cronExpr,
      () => {
        void runJob(job.name);
      },
      { timezone: SCHEDULER_TIME_ZONE },
    ),
  );
}
