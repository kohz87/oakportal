import { schedule } from "node-cron";
import { logger } from "@/lib/log/logger";
import { getRegisteredJobs } from "./registry";
import { runJob } from "./run-job";

export const SCHEDULER_TIME_ZONE = "Asia/Singapore";

let started = false;

// Schedules every registered job with node-cron. Does nothing unless SCHEDULER_ENABLED=true.
// Call once at server startup.
export function startScheduler(): ReturnType<typeof schedule>[] {
  if (process.env.SCHEDULER_ENABLED !== "true") {
    logger.info("scheduler disabled");
    return [];
  }
  if (started) return [];
  started = true;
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
