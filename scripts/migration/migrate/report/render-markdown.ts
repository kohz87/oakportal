import type { MigrationReport } from "./build-report";

// Markdown version of the report, for people to read after a run.
export function renderMarkdown(report: MigrationReport): string {
  const lines: string[] = [];
  lines.push(`# Migration report ${report.generatedAt}`, "");
  lines.push(`- Dry run: ${report.dryRun ? "yes" : "no"}`);
  lines.push(`- Workspace: ${report.workspace.slug} (${report.workspace.id}${report.workspace.created ? ", created" : ""})`);
  lines.push(`- Source tenant id: ${report.sourceTenantId}`, "");
  lines.push("## Counts by module", "", "| Module | Table | Read | Written | Skipped |", "| --- | --- | ---: | ---: | ---: |");
  for (const m of report.modules) {
    for (const [table, c] of Object.entries(m.tables)) {
      lines.push(`| ${m.module} | ${table} | ${c.read} | ${c.written} | ${c.skipped} |`);
    }
  }
  lines.push("", "## Warnings", "");
  if (report.warnings.length === 0) lines.push("None.");
  for (const w of report.warnings) lines.push(`- [${w.module}] ${w.table}${w.sourceId ? " " + w.sourceId : ""}: ${w.message}`);
  lines.push("", "## Not carried over", "");
  for (const g of report.gaps) lines.push(`- ${g}`);
  lines.push("");
  return lines.join("\n");
}
