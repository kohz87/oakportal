import { cronToSchedule } from "@/lib/backup/schedule/cron-to-schedule";
import type { BackupFrequency } from "@/lib/backup/schedule/backup-schedule-types";

export interface ScheduleFormValues {
  enabled: boolean;
  frequency: BackupFrequency;
  time: string;
  keep: number;
}

export const DEFAULT_SCHEDULE_VALUES: ScheduleFormValues = { enabled: false, frequency: "DAILY", time: "00:00", keep: 14 };

// The form's starting values from the saved schedule row (or the defaults when none is saved).
export function scheduleFormValues(row: { cronPattern: string; isEnabled: boolean; maxBackups: number } | null): ScheduleFormValues {
  if (!row) return DEFAULT_SCHEDULE_VALUES;
  const stored = cronToSchedule(row.cronPattern);
  if (!stored) return { ...DEFAULT_SCHEDULE_VALUES, enabled: row.isEnabled, keep: row.maxBackups };
  const time = String(stored.hour).padStart(2, "0") + ":" + String(stored.minute).padStart(2, "0");
  return { enabled: row.isEnabled, frequency: stored.frequency, time, keep: row.maxBackups };
}
