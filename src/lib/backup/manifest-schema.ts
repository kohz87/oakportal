import { z } from "zod";

// What a backup file says about itself. Written first in the archive as manifest.json.
export const manifestSchema = z.object({
  formatVersion: z.literal(1),
  workspaceId: z.string().min(1),
  createdAt: z.string().min(1),
  schemaMigration: z.string().nullable(),
  models: z.record(z.string(), z.number().int().nonnegative()),
  // Stored files whose bytes were missing on disk when the backup was made (the row is in the backup, the file is not). Older backups have none.
  missingFiles: z.array(z.object({ storedFileId: z.string().min(1), key: z.string() })).default([]),
  files: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string(),
      mimeType: z.string(),
      sizeBytes: z.number().int().nonnegative(),
      sha256: z.string(),
      entry: z.string().min(1),
    }),
  ),
});

export type BackupManifest = z.infer<typeof manifestSchema>;
