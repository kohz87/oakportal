import type { ExpectedDifference } from "./report-types";
import type { TableVerification } from "../types";

// Rows that are skipped on purpose (the report and the mapping agree), with their reasons and row-level warnings.
export function expectedDifferences(tables: TableVerification[]): ExpectedDifference[] {
  return tables
    .filter((t) => t.verifiedSkipped > 0 || (t.expectation?.skipped ?? 0) > 0 || (t.expectation?.rowWarnings.length ?? 0) > 0)
    .map((t) => ({
      table: t.table,
      module: t.module,
      reportSkipped: t.expectation?.skipped ?? 0,
      mappingSkipped: t.verifiedSkipped,
      reasons: t.skipReasons,
      rowWarnings: t.expectation?.rowWarnings ?? [],
    }));
}
