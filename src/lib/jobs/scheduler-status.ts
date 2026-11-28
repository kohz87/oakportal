// True when this process runs the scheduled jobs (SCHEDULER_ENABLED is exactly "true", the same test the server start uses).
export function isSchedulerEnabled(): boolean {
  return process.env.SCHEDULER_ENABLED === "true";
}
