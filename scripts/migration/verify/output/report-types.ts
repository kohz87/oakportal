import type { Finding } from "../types";

export interface ExpectedDifference {
  table: string;
  module: string;
  reportSkipped: number;
  mappingSkipped: number;
  reasons: Record<string, number>;
  rowWarnings: { sourceId: string | null; message: string }[];
}

export interface TableSummaryRow {
  module: string;
  table: string;
  sourceRead: number;
  writable: number;
  skipped: number;
  matched: number;
  missing: number;
  inBin: number;
  workspaceRows: number | null;
  reportRead: number | null;
  reportWritten: number | null;
  reportSkipped: number | null;
  reportFile: string | null;
}

export interface VerifySummary {
  tables: number;
  rowsMatched: number;
  fieldRowsCompared: number;
  fileChecks: number;
  fileNotChecked: number;
  // Matched rows in the recycle bin (migrated soft-deleted rows start there; the nightly purge removes them after 30 days).
  rowsInBin: number;
  unexpectedFindings: number;
  informationalFindings: number;
  exitCode: number;
}

export interface VerifyReport {
  generatedAt: string;
  workspace: { slug: string; id: string };
  sourceTenantId: string;
  reportsUsed: string[];
  summary: VerifySummary;
  tables: TableSummaryRow[];
  findings: Finding[];
  expectedDifferences: ExpectedDifference[];
}
