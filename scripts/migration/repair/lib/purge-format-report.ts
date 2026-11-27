import type { PurgeReport } from "./purge-types";

// The lines the tool prints: counts per table, never a value, an address or a key.
export function purgeFormatReport(report: PurgeReport): string[] {
  const verb = report.dryRun ? "would be removed" : "removed";
  const lines = [(report.dryRun ? "Dry run: nothing was changed. " : "") + "Workspace " + report.workspaceSlug + " (" + report.workspaceId + ")"];
  let rows = 0;
  for (const { table, count } of report.counts.deleted) {
    rows += count;
    if (count > 0) lines.push("  " + table + ": " + count + " row(s) " + verb);
  }
  if (report.counts.cleared > 0) lines.push("  " + report.counts.cleared + " link(s) between rows cleared first so the rows can go");
  lines.push(
    "Users " + verb + ": " + report.users.deleted + "; kept because they belong to another workspace: " + report.users.keptWithOtherMembership +
      "; kept because other rows still point at them: " + report.users.keptStillReferenced,
  );
  lines.push("Files " + verb + ": " + report.files.removed);
  lines.push("Total rows " + verb + ": " + rows);
  if (report.audit === "written") lines.push("Audit entry written in another workspace.");
  if (report.audit === "none-no-other-workspace") lines.push("No other workspace exists, so no audit entry was written.");
  return lines;
}
