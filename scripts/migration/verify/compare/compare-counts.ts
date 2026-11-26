import type { Finding, TableVerification } from "../types";

// Count checks for one table against the migrator's last report: rows read, rows written, rows skipped. Workspace rows
// beyond the ones matched by id are listed as informational (jobs can add rows after a migration).
export function compareCounts(tv: TableVerification): Finding[] {
  const make = (kind: Finding["kind"], note: string): Finding => ({ table: tv.table, id: null, field: "count", kind, source: null, target: null, note });
  const e = tv.expectation;
  if (e === null) return [make("no-report", "no migrator report has this table, so its counts were not checked")];
  const out: Finding[] = [];
  if (tv.sourceRead !== e.read) out.push(make("source-drift", "source has " + tv.sourceRead + " rows; the report read " + e.read));
  if (tv.verifiedWritable !== e.written) out.push(make("count", "the mapping writes " + tv.verifiedWritable + " rows; the report wrote " + e.written));
  if (tv.verifiedSkipped !== e.skipped) out.push(make("count", "the mapping skips " + tv.verifiedSkipped + " rows; the report skipped " + e.skipped));
  if (tv.workspaceRows !== null && tv.workspaceRows > tv.matched) {
    out.push(make("extra-in-target", (tv.workspaceRows - tv.matched) + " workspace rows are not matched to a source row"));
  }
  return out;
}
