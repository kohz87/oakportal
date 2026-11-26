import { cleanupAuthJob } from "./jobs/cleanup-auth";
import { getJob, registerJob } from "./registry";

// Registers the built-in jobs. Safe to call more than once.
export function registerCoreJobs(): void {
  if (getJob("cleanup-auth")) return;
  registerJob("cleanup-auth", "17 3 * * *", cleanupAuthJob);
}
