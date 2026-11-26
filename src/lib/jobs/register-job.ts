import { validate } from "node-cron";
import { jobs } from "./job-store";
import type { JobHandler } from "./types";

// Adds a job to the registry (re-registering the same name and cron replaces it). The cron expression is checked here so a typo fails at startup.
export function registerJob(name: string, cronExpr: string, handler: JobHandler): void {
  if (!name.trim()) throw new Error("Job name is required.");
  if (!validate(cronExpr)) throw new Error('Job "' + name + '" has an invalid cron expression: ' + cronExpr);
  const existing = jobs.get(name);
  if (existing && existing.cronExpr !== cronExpr) {
    throw new Error('Job "' + name + '" is already registered with a different schedule.');
  }
  // Same name and schedule: replace the handler (dev hot reload re-runs module code).
  jobs.set(name, { name, cronExpr, handler });
}
