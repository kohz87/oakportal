export interface RestorePreviewModel {
  model: string;
  inBackup: number;
  current: number;
  /** Rows the backup holds minus the rows the workspace holds now. Negative means rows would be removed. */
  change: number;
}

export interface RestorePreview {
  backupId: string;
  backupName: string;
  createdAt: Date;
  schemaMigration: { backup: string | null; current: string | null };
  models: RestorePreviewModel[];
  files: { inBackup: number; current: number };
}
