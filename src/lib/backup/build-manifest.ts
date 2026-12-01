import { BACKUP_FORMAT_VERSION } from "./backup-format";
import type { BackupManifest } from "./manifest-schema";

export interface BuildManifestInput {
  workspaceId: string;
  createdAt: Date;
  schemaMigration: string | null;
  models: Record<string, number>;
  files: BackupManifest["files"];
  missingFiles?: BackupManifest["missingFiles"];
  templateFiles?: BackupManifest["templateFiles"];
  missingTemplateFiles?: BackupManifest["missingTemplateFiles"];
}

// The manifest for a backup: the format version, the schema migration it was taken at, the row count per model
// and the stored files it carries.
export function buildManifest(input: BuildManifestInput): BackupManifest {
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    workspaceId: input.workspaceId,
    createdAt: input.createdAt.toISOString(),
    schemaMigration: input.schemaMigration,
    models: input.models,
    missingFiles: input.missingFiles ?? [],
    templateFiles: input.templateFiles ?? [],
    missingTemplateFiles: input.missingTemplateFiles ?? [],
    files: input.files,
  };
}
