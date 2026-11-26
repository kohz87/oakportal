export type BackupFrequency = "DAILY" | "WEEKLY";

// Wall-clock time in Singapore (Asia/Singapore has no daylight saving).
export interface BackupTime {
  hour: number;
  minute: number;
}
