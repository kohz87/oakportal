// The columns the backup screens and services read from a WorkspaceBackup row (never the stored file bytes).
export const BACKUP_SELECT = {
  id: true,
  name: true,
  backupType: true,
  status: true,
  storedFileId: true,
  manifestJson: true,
  databaseSizeBytes: true,
  filesSizeBytes: true,
  totalSizeBytes: true,
  filesCount: true,
  errorMessage: true,
  createdAt: true,
  completedAt: true,
} as const;
