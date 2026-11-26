import { z } from "zod";
import { backupPasswordSchema } from "@/lib/backup/lock/backup-password-schema";
import { backupIdSchema } from "@/server/backups/schemas";

const typedPassword = z.string().min(1, "Type the password.");
const SAME_MESSAGE = "The two passwords do not match.";

export const setBackupLockSchema = z
  .object({ password: backupPasswordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { message: SAME_MESSAGE, path: ["confirmPassword"] });

export const changeBackupLockSchema = z
  .object({
    currentPassword: typedPassword,
    newPassword: backupPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: SAME_MESSAGE, path: ["confirmPassword"] });

export const removeBackupLockSchema = z.object({ currentPassword: typedPassword });

export const lockedDownloadSchema = backupIdSchema.extend({ password: typedPassword });

export const restoreBackupSchema = backupIdSchema.extend({ password: z.string().optional() });
