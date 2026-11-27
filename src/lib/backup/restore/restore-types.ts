import type { PurgeStep } from "../../../../scripts/migration/repair/lib/purge-types";

export type BackupRow = Record<string, unknown>;

// A backup file read into memory and checked: its manifest, the rows of every model and the bytes of every stored file.
export interface RestoreArchive {
  schemaMigration: string | null;
  createdAt: string;
  rows: Record<string, BackupRow[]>;
  files: Map<string, Uint8Array>;
  fileCount: number;
  // Ids of stored files the backup lists as missing on disk: their rows come back, their files stay missing.
  missingFileIds: Set<string>;
}

// A column that points at the global User table. Rows that name an account that is gone are handled by resolveMissingUsers.
export interface UserReference {
  table: string;
  column: string;
  notNull: boolean;
  cascade: boolean;
}

// What the restore does, worked out from the live schema: the SQL steps that clear the replaced tables (children first, circles
// broken by clearing a link), the order to put rows back (parents first) and the columns to fill in last.
export interface RestorePlan {
  steps: PurgeStep[];
  insertOrder: string[];
  cycleColumns: Map<string, string[]>;
  userRefs: UserReference[];
}

export interface RestoreRun {
  archive: RestoreArchive;
  plan: RestorePlan;
  backup: { id: string; name: string };
  safety: { id: string; name: string };
}

export interface RestoreModelCount {
  model: string;
  removed: number;
  restored: number;
}

// The result of a restore, for the audit entry and the screen. Counts and names only; no record contents, no secrets.
export interface RestoreReport {
  backupId: string;
  backupName: string;
  safetyBackupId: string;
  safetyBackupName: string;
  rowsRemoved: number;
  rowsRestored: number;
  filesRemoved: number;
  filesRestored: number;
  models: RestoreModelCount[];
  secretsKept: number;
  secretsLeftEmpty: number;
  accountRefsCleared: number;
  rowsSkipped: number;
  notices: string[];
}
