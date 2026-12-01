/** same: restorable as is. older: restorable, rows are upgraded. gap, newer or unknown: refused. */
export type MigrationRelation = "same" | "older" | "gap" | "newer" | "unknown";

export interface RestorePreviewModel {
  model: string;
  inBackup: number;
  current: number;
  /** Rows the backup holds minus the rows the workspace holds now. Negative means rows would be removed. */
  change: number;
}

/** A record type the backup does not hold that the restore would clear, with how many records exist now. */
export interface RestorePreviewCleared {
  model: string;
  current: number;
}

export interface RestorePreview {
  backupId: string;
  backupName: string;
  createdAt: Date;
  schemaMigration: { backup: string | null; current: string | null; relation: MigrationRelation; message: string };
  models: RestorePreviewModel[];
  /** Only for an older backup: record types it lacks (they did not exist then) whose current records would be cleared. */
  cleared: RestorePreviewCleared[];
  files: { inBackup: number; current: number };
  /** Word template files carried in the backup, and how many the backup could not include (missing or changed on disk when it was made). */
  templateFiles: { inBackup: number; leftOut: number };
}
