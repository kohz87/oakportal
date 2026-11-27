// What runOakcloudImport returns. Counts, ids and reasons only: no ID numbers, secrets or row values.
export interface OakcloudImportModuleReport {
  module: string;
  read: number;
  written: number;
  skipped: number;
  warnings: string[];
}

export interface OakcloudImportWorkspaceReport {
  id: string;
  name: string;
  slug: string;
  modules: OakcloudImportModuleReport[];
  verify?: { passed: boolean; unexpected: number; summary: string };
}

export interface OakcloudImportReport {
  backupId: string;
  backupName: string;
  createdAt: string;
  dryRun: boolean;
  schemaCheck: { ok: boolean; unknownMigrations: string[]; missingMigrations: string[] };
  workspaces: OakcloudImportWorkspaceReport[];
  lockedSecrets: number;
  skippedFiles: number;
  blockers: string[];
  warnings: string[];
}
