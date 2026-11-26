import type { TableVerification } from "../types";
import { expectedDifferences } from "./expected-differences";
import { summarizeVerification } from "./summarize-verification";
import type { VerifyReport } from "./report-types";

export interface BuildVerifyInput {
  generatedAt: string;
  slug: string;
  workspaceId: string;
  sourceTenantId: string;
  tables: TableVerification[];
}

// The whole verification result: summary, one line per table, every finding and the expected differences.
export function buildVerifyReport(input: BuildVerifyInput): VerifyReport {
  const reportsUsed = [...new Set(input.tables.flatMap((t) => (t.expectation ? [t.expectation.reportFile] : [])))];
  return {
    generatedAt: input.generatedAt,
    workspace: { slug: input.slug, id: input.workspaceId },
    sourceTenantId: input.sourceTenantId,
    reportsUsed,
    summary: summarizeVerification(input.tables),
    tables: input.tables.map((t) => ({
      module: t.module,
      table: t.table,
      sourceRead: t.sourceRead,
      writable: t.verifiedWritable,
      skipped: t.verifiedSkipped,
      matched: t.matched,
      missing: t.missing,
      inBin: t.inBin,
      workspaceRows: t.workspaceRows,
      reportRead: t.expectation?.read ?? null,
      reportWritten: t.expectation?.written ?? null,
      reportSkipped: t.expectation?.skipped ?? null,
      reportFile: t.expectation?.reportFile ?? null,
    })),
    findings: input.tables.flatMap((t) => t.findings),
    expectedDifferences: expectedDifferences(input.tables),
  };
}
