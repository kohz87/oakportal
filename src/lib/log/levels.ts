export const LOG_LEVELS = ["fatal", "error", "warn", "info", "debug", "trace"] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

const RANK: Record<LogLevel, number> = { fatal: 0, error: 1, warn: 2, info: 3, debug: 4, trace: 5 };

// The level named by LOG_LEVEL. Empty or unknown values fall back to "info".
export function configuredLogLevel(): LogLevel {
  const raw = (process.env.LOG_LEVEL ?? "").trim().toLowerCase();
  return (LOG_LEVELS as readonly string[]).includes(raw) ? (raw as LogLevel) : "info";
}

// A message at a level is written when the configured level is at least as verbose.
export function shouldLog(level: LogLevel): boolean {
  return RANK[level] <= RANK[configuredLogLevel()];
}
