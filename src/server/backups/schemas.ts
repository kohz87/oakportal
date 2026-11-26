import { z } from "zod";
import { parseTimeOfDay } from "@/lib/backup/schedule/parse-time-of-day";

export const BACKUP_TYPES = ["MANUAL", "SCHEDULED"] as const;

export const createBackupSchema = z.object({
  name: z.string().trim().max(120, "Keep the name to 120 characters.").optional(),
  backupType: z.enum(BACKUP_TYPES).optional(),
});

export const backupIdSchema = z.object({
  backupId: z.string().trim().min(1, "Choose a backup.").max(64),
});

export const saveBackupScheduleSchema = z.object({
  enabled: z.boolean(),
  frequency: z.enum(["DAILY", "WEEKLY"]),
  time: z
    .string()
    .trim()
    .refine((text) => parseTimeOfDay(text) !== null, "Enter the time as HH:MM, for example 00:00."),
  keep: z
    .number({ message: "Enter how many backups to keep." })
    .int("Enter a whole number.")
    .min(1, "Keep at least one backup.")
    .max(60, "Keep at most 60 backups."),
});
