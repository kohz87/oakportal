import { LOG_LEVELS, type LogLevel } from "./level-constants";

// The level named by LOG_LEVEL. Empty or unknown values fall back to "info".
export function configuredLogLevel(): LogLevel {
  const raw = (process.env.LOG_LEVEL ?? "").trim().toLowerCase();
  return (LOG_LEVELS as readonly string[]).includes(raw) ? (raw as LogLevel) : "info";
}
