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
}

export interface OakcloudImportWorkspaceReport {
  id: string;
  name: string;
  slug: string;
  // The Oakportal workspace the data went to (it can differ from id when the slug already existed). Set by an import.
  workspaceId?: string;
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
