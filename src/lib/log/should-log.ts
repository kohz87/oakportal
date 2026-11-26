import { configuredLogLevel } from "./configured-log-level";
import { RANK, type LogLevel } from "./level-constants";

// A message at a level is written when the configured level is at least as verbose.
export function shouldLog(level: LogLevel): boolean {
  return RANK[level] <= RANK[configuredLogLevel()];
}
