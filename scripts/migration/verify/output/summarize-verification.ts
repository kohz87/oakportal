import { exitCodeFor } from "../decide/exit-code-for";
import { isUnexpected } from "../decide/is-unexpected";
import type { TableVerification } from "../types";
import type { VerifySummary } from "./report-types";

// Totals for the report header and the exit code.
export function summarizeVerification(tables: TableVerification[]): VerifySummary {
  const findings = tables.flatMap((t) => t.findings);
  const unexpected = findings.filter(isUnexpected).length;
  const sum = (pick: (t: TableVerification) => number): number => tables.reduce((acc, t) => acc + pick(t), 0);
  return {
    tables: tables.length,
    rowsMatched: sum((t) => t.matched),
    fieldRowsCompared: sum((t) => t.fieldRows),
    fileChecks: sum((t) => t.fileChecks),
    fileNotChecked: sum((t) => t.fileNotChecked),
    rowsInBin: sum((t) => t.inBin),
    unexpectedFindings: unexpected,
    informationalFindings: findings.length - unexpected,
    exitCode: exitCodeFor(findings),
  };
}
