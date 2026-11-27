import type { ReportExpectation, TableVerification } from "../types";

// A table's verification before any row is looked at.
export function emptyTableVerification(
  module: string,
  table: string,
  expectation: ReportExpectation | null,
  sourceRead: number,
): TableVerification {
  return {
    module,
    table,
    sourceRead,
    verifiedWritable: 0,
    verifiedSkipped: 0,
    skipReasons: {},
    matched: 0,
    missing: 0,
    inBin: 0,
    workspaceRows: null,
    fieldRows: 0,
    fileChecks: 0,
    fileNotChecked: 0,
    idNumberJsonValues: 0,
    expectation,
    findings: [],
  };
}
