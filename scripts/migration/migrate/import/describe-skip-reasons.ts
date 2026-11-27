import type { OakcloudImportModuleReport } from "../report/oakcloud-import-report";

// One line per table that skipped rows: "Document: skipped 666 (parent Company was not migrated: 600; ...)".
// Reasons name fields and rules only, never row values.
export function describeSkipReasons(module: OakcloudImportModuleReport): string[] {
  const lines: string[] = [];
  for (const [table, counts] of Object.entries(module.tables ?? {})) {
    if (counts.skipped === 0) continue;
    const reasons = Object.entries(counts.reasons).sort((a, b) => b[1] - a[1]).map(([reason, n]) => reason + ": " + n);
    lines.push(table + ": skipped " + counts.skipped + " of " + counts.read + (reasons.length > 0 ? " (" + reasons.join("; ") + ")" : ""));
  }
  return lines;
}
