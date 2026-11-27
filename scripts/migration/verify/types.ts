// Shared shapes for the verification tool. Values in findings are already masked where they are secret.

export type FindingKind =
  | "mismatch"
  | "missing-in-target"
  | "extra-in-target"
  | "count"
  | "source-drift"
  | "no-report"
  | "file"
  | "not-checked"
  | "sensitive";

export interface Finding {
  table: string;
  id: string | null;
  field: string;
  kind: FindingKind;
  source: string | null;
  target: string | null;
  note: string | null;
}

// One table's numbers from a migrator report, with the newest report that has the table.
export interface ReportExpectation {
  read: number;
  written: number;
  skipped: number;
  reasons: Record<string, number>;
  reportFile: string;
  rowWarnings: { sourceId: string | null; message: string }[];
}

export interface TableVerification {
  module: string;
  table: string;
  sourceRead: number;
  verifiedWritable: number;
  verifiedSkipped: number;
  skipReasons: Record<string, number>;
  matched: number;
  missing: number;
  // Matched rows that sit in the recycle bin (deletedAt set). Migrated soft-deleted rows start there (S3).
  inBin: number;
  workspaceRows: number | null;
  fieldRows: number;
  fileChecks: number;
  fileNotChecked: number;
  // JSON values that hold an ID number. They are kept as imported and masked by the app on display, so this is a count, not a failure.
  idNumberJsonValues: number;
  expectation: ReportExpectation | null;
  findings: Finding[];
}

// The parts of a migrator report JSON that verification reads.
export interface SavedReport {
  dryRun: boolean;
  workspace: { slug: string; id: string; created: boolean };
  sourceTenantId: string;
  modules: {
    module: string;
    tables: Record<string, { read: number; written: number; skipped: number; reasons: Record<string, number> }>;
  }[];
  warnings: { module: string; table: string; sourceId: string | null; message: string }[];
}

export interface ReportEntry {
  file: string;
  report: SavedReport;
}
