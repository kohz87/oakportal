import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { readStoredConfig } from "@/server/pipelines/read-stored-config";

// The day a Wait until a date stage ends (YYYY-MM-DD), or null when it cannot be worked out yet.
// Mode DATE (the default) waits for the date in the settings. Mode DUE_DATE waits for the due date of the task's deadline
// (or the task's own due date when it has no deadline), moved by offsetDays (negative for "before").
export function computeWaitTarget(actionConfig: unknown, taskDueDate: Date | null, deadlineDueDate: Date | null): string | null {
  const config = readStoredConfig(actionConfig);
  const date = typeof config.date === "string" ? config.date : null;
  if (config.mode !== "DUE_DATE") return date;
  const base = deadlineDueDate ?? taskDueDate;
  if (!base) return null;
  const offset = typeof config.offsetDays === "number" ? config.offsetDays : 0;
  return shiftDayKey(storedDayKey(base), offset);
}
