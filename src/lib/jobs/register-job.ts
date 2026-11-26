import { validate } from "node-cron";
import { logger } from "@/lib/log/logger";
import { jobs } from "./job-store";
import type { JobHandler } from "./types";

// Adds a job to the registry (registering the same name again replaces it; a different cron is replaced with a warning). The cron expression is checked here so a typo fails at startup.
export function registerJob(name: string, cronExpr: string, handler: JobHandler): void {
  if (!name.trim()) throw new Error("Job name is required.");
  if (!validate(cronExpr)) throw new Error('Job "' + name + '" has an invalid cron expression: ' + cronExpr);
  const existing = jobs.get(name);
  if (existing && existing.cronExpr !== cronExpr) {
    logger.warn("Job re-registered with a different schedule", { name, from: existing.cronExpr, to: cronExpr });
  }
  // Replace the entry (dev hot reload re-runs module code).
  jobs.set(name, { name, cronExpr, handler });
}
