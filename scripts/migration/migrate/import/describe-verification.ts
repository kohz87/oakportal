import { shownCode } from "../../../../src/lib/labels/shown-code";
import { isUnexpected } from "../../verify/decide/is-unexpected";
import type { VerifyReport } from "../../verify/output/report-types";

const MAX_LISTED = 50;

// The report's verify entry for one workspace, and the finding lines to add to the report's warnings. Findings are named by
// table, id, field and kind only; the values they compared are never included.
export function describeVerification(report: VerifyReport): {
  verify: { passed: boolean; unexpected: number; summary: string };
  lines: string[];
} {
  const s = report.summary;
  const unexpected = report.findings.filter(isUnexpected);
  const lines = unexpected
    .slice(0, MAX_LISTED)
    .map((f) => "Verify " + report.workspace.slug + ": " + shownCode(f.table) + (f.id ? " " + f.id : "") + " " + shownCode(f.field) + " " + f.kind + (f.note ? ": " + f.note : ""));
  if (unexpected.length > MAX_LISTED) lines.push("Verify " + report.workspace.slug + ": " + (unexpected.length - MAX_LISTED) + " more finding(s) not listed");
  return {
    verify: {
      passed: s.exitCode === 0,
      unexpected: s.unexpectedFindings,
      summary: s.tables + " tables checked, " + s.rowsMatched + " rows matched, " + s.fileChecks + " files checked, " + s.unexpectedFindings + " unexpected finding(s)",
    },
    lines,
  };
}
