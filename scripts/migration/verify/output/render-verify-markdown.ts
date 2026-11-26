import type { VerifyReport } from "./report-types";

// The Markdown copy of the verification report. Secret values are already masked in the findings.
export function renderVerifyMarkdown(report: VerifyReport): string {
  const cell = (value: string | number | null): string => (value === null ? "" : String(value).replace(/\|/g, "\\|").replace(/\n/g, " "));
  const lines: string[] = [];
  const s = report.summary;
  lines.push("# Verification report " + report.generatedAt, "");
  lines.push("- Workspace: " + cell(report.workspace.slug) + " (" + cell(report.workspace.id) + ")");
  lines.push("- Reports used: " + (report.reportsUsed.length === 0 ? "none" : report.reportsUsed.map((f) => cell(f)).join(", ")));
  lines.push("- Exit code: " + s.exitCode + " (" + (s.exitCode === 0 ? "passed" : "FAILED") + ")", "");
  lines.push("## Summary", "", "| Tables | Rows matched | Field rows compared | Files checked | Files not checked | Rows in recycle bin | Unexpected findings | Informational |", "| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  lines.push("| " + [s.tables, s.rowsMatched, s.fieldRowsCompared, s.fileChecks, s.fileNotChecked, s.rowsInBin, s.unexpectedFindings, s.informationalFindings].map((v) => cell(v)).join(" | ") + " |", "");
  lines.push("## Tables", "", "| Module | Table | Source rows | Writable | Skipped | Matched | Missing | In bin | Workspace rows | Report read | Report written | Report skipped |", "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const t of report.tables) {
    const values = [t.module, t.table, t.sourceRead, t.writable, t.skipped, t.matched, t.missing, t.inBin, t.workspaceRows, t.reportRead, t.reportWritten, t.reportSkipped];
    lines.push("| " + values.map((v) => cell(v)).join(" | ") + " |");
  }
  lines.push("", "## Findings", "");
  if (report.findings.length === 0) lines.push("None.", "");
  else {
    lines.push("| Table | Id | Field | Kind | Source | Target | Note |", "| --- | --- | --- | --- | --- | --- | --- |");
    for (const f of report.findings) {
      lines.push("| " + [f.table, f.id, f.field, f.kind, f.source, f.target, f.note].map((v) => cell(v)).join(" | ") + " |");
    }
    lines.push("");
  }
  lines.push("## Expected differences", "");
  if (report.expectedDifferences.length === 0) lines.push("None.", "");
  for (const d of report.expectedDifferences) {
    lines.push("- " + cell(d.table) + ": report skipped " + d.reportSkipped + ", mapping skips " + d.mappingSkipped);
    for (const [reason, count] of Object.entries(d.reasons)) lines.push("  - " + cell(count) + " x " + cell(reason));
    for (const w of d.rowWarnings) lines.push("  - row " + cell(w.sourceId) + ": " + cell(w.message));
  }
  return lines.join("\n") + "\n";
}
