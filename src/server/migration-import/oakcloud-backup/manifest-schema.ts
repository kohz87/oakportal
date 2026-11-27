import { z } from "zod";
import { isSafeStorageKey } from "./is-safe-storage-key";

// Mirrors FullBackupManifest in Oakcloud's src/services/backup/full/types.ts (format 1). Only structure is checked here;
// no length caps that Oakcloud does not itself enforce.
const tableSchema = z.object({
  name: z.string().regex(/^[A-Za-z0-9_]+$/),
  columns: z.array(z.string().min(1)),
  rows: z.number().int().nonnegative(),
});

const fileSchema = z.object({
  key: z.string().min(1).refine(isSafeStorageKey, "unsafe storage key"),
  size: z.number().int().nonnegative(),
  contentType: z.string(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});

export const fullBackupManifestSchema = z.object({
  format: z.literal("oakcloud-full-backup"),
  formatVersion: z.literal(1),
  backupId: z.string().min(1),
  name: z.string(),
  createdAt: z.string(),
  migrations: z.array(z.string()),
  workspaces: z.array(z.object({ id: z.string().min(1), name: z.string() })),
  tables: z.array(tableSchema),
  files: z.array(fileSchema),
  skippedFiles: z.array(z.object({ key: z.string(), reason: z.string() })),
  lockedSecrets: z.number().int().nonnegative(),
  totals: z.object({
    rows: z.number().int().nonnegative(),
    files: z.number().int().nonnegative(),
    fileBytes: z.number().nonnegative(),
  }),
});

export type FullBackupManifest = z.infer<typeof fullBackupManifestSchema>;
