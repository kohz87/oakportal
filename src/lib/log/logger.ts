import { shouldLog, type LogLevel } from "./levels";
import { redactValue } from "./redact";

type LogFields = Record<string, unknown>;

// Writes one JSON line to stdout. Level comes from LOG_LEVEL. Sensitive field values are redacted.
function write(level: LogLevel, message: string, fields: LogFields = {}): void {
  if (!shouldLog(level)) return;
  const safeFields = redactValue(fields) as LogFields;
  const line = { ...safeFields, time: new Date().toISOString(), level, message };
  process.stdout.write(JSON.stringify(line) + "\n");
}

export const logger = {
  debug: (message: string, fields?: LogFields) => write("debug", message, fields),
  info: (message: string, fields?: LogFields) => write("info", message, fields),
  warn: (message: string, fields?: LogFields) => write("warn", message, fields),
  error: (message: string, fields?: LogFields) => write("error", message, fields),
};
