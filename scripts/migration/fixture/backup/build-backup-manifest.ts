import type { FullBackupManifest } from "@/server/migration-import/oakcloud-backup/manifest-schema";

export interface ManifestInput {
  backupId: string;
  name: string;
  createdAt: string;
  migrations: string[];
  workspaces: Array<{ id: string; name: string }>;
  tables: Array<{ name: string; columns: string[]; rows: number }>;
  files: Array<{ key: string; size: number; contentType: string; sha256: string }>;
  lockedSecrets: number;
}

// The manifest in Oakcloud's shape (format 1). The reader validates it again with the zod schema.
export function buildBackupManifest(input: ManifestInput): FullBackupManifest {
  return {
    format: "oakcloud-full-backup",
    formatVersion: 1,
    backupId: input.backupId,
    name: input.name,
    createdAt: input.createdAt,
    migrations: input.migrations,
    workspaces: input.workspaces,
    tables: input.tables,
    files: input.files,
    skippedFiles: [],
    lockedSecrets: input.lockedSecrets,
    totals: {
      rows: input.tables.reduce((sum, table) => sum + table.rows, 0),
      files: input.files.length,
      fileBytes: input.files.reduce((sum, file) => sum + file.size, 0),
    },
  };
}
