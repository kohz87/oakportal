// What runOakcloudImport returns. Counts, ids and reasons only: no ID numbers, secrets or row values.
export interface OakcloudImportModuleReport {
  module: string;
  read: number;
  written: number;
  skipped: number;
  warnings: string[];
  // Per table: counts and the skipped rows by reason (reasons name fields and rules, never values). Missing in reports saved
  // before this was added.
  tables?: Record<string, OakcloudImportTableReport>;
}

export interface OakcloudImportTableReport {
  read: number;
  written: number;
  skipped: number;
  reasons: Record<string, number>;
  // Rows created and rows overwritten in an existing workspace. Missing in previews and in older reports.
  created?: number;
  updated?: number;
  // Rows that already existed and were left as they were (a person already in Oakportal), not overwritten.
  kept?: number;
}

export interface OakcloudImportWorkspaceReport {
  id: string;
  name: string;
  slug: string;
  // The Oakportal workspace the data went to (it can differ from id when the slug already existed). Set by an import.
  workspaceId?: string;
  // True when this run created the workspace. False when it already existed (existed is then true): a re-import overwrites the
  // rows that came from the backup. Missing in reports saved before this was added.
  created?: boolean;
  existed?: boolean;
  modules: OakcloudImportModuleReport[];
  verify?: { passed: boolean; unexpected: number; summary: string };
}

export interface OakcloudImportReport {
  backupId: string;
  backupName: string;
  createdAt: string;
  dryRun: boolean;
  schemaCheck: { ok: boolean; unknownMigrations: string[]; missingMigrations: string[]; inconsistencies?: string[] };
  workspaces: OakcloudImportWorkspaceReport[];
  lockedSecrets: number;
  skippedFiles: number;
  blockers: string[];
  warnings: string[];
}
