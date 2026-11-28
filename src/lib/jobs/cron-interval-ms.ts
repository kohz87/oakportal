const MINUTE_MS = 60_000;

// How often a simple cron expression fires: every n minutes ("*/n * * * *"), hourly, or daily. Day and month fields are ignored.
export function cronIntervalMs(cronExpr: string): number {
  const [minute = "", hour = ""] = cronExpr.trim().split(/\s+/);
  const step = /^\*\/(\d+)$/.exec(minute);
  if (step) return Number(step[1]) * MINUTE_MS;
  if (hour === "*") return 60 * MINUTE_MS;
  return 24 * 60 * MINUTE_MS;
}
