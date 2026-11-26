import { validate } from "node-cron";
import type { JobDefinition, JobHandler } from "./types";

const jobs = new Map<string, JobDefinition>();

// Adds a job to the registry. The cron expression is checked here so a typo fails at startup.
export function registerJob(name: string, cronExpr: string, handler: JobHandler): void {
  if (!name.trim()) throw new Error("Job name is required.");
  if (jobs.has(name)) throw new Error('Job "' + name + '" is already registered.');
  if (!validate(cronExpr)) throw new Error('Job "' + name + '" has an invalid cron expression: ' + cronExpr);
  jobs.set(name, { name, cronExpr, handler });
}

export function getJob(name: string): JobDefinition | undefined {
  return jobs.get(name);
}

export function getRegisteredJobs(): JobDefinition[] {
  return [...jobs.values()];
}
