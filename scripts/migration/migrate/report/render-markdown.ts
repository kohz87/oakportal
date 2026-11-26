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
  lines.push("", "## Recycle bin (soft-deleted in Oakcloud)", "");
  lines.push("Rows soft-deleted in Oakcloud are copied with deletedAt set to the run time, so staff have 30 days to review them in the bin before the nightly purge (R18).", "");
  const binned = report.modules.flatMap((m) => Object.entries(m.tables).filter(([, c]) => c.binned).map(([table, c]) => ({ m: m.module, table, b: c.binned! })));
  if (binned.length === 0) lines.push("None.");
  else lines.push("| Module | Table | Rows in bin | Oakcloud deleted (earliest) | Oakcloud deleted (latest) |", "| --- | --- | ---: | --- | --- |");
  for (const { m, table, b } of binned) lines.push(`| ${m} | ${table} | ${b.count} | ${b.earliest} | ${b.latest} |`);
  lines.push("", "## Warnings", "");
  if (report.warnings.length === 0) lines.push("None.");
  for (const w of report.warnings) lines.push(`- [${w.module}] ${w.table}${w.sourceId ? " " + w.sourceId : ""}: ${w.message}`);
  lines.push("", "## Not carried over", "");
  for (const g of report.gaps) lines.push(`- ${g}`);
  lines.push("");
  return lines.join("\n");
}
