import type { OakcloudImportRow } from "./import-record-types";

export type ImportGate = { ok: true } | { ok: false; reason: string };

type ReportLike = { blockers?: unknown; schemaCheck?: { ok?: unknown } };

// Whether "Import now" may run: a preview with no blockers and a passed schema check exists, and the file is still there.
export function importGate(record: Pick<OakcloudImportRow, "status" | "storedPath" | "dryRunReport">): ImportGate {
  if (record.storedPath === null) return { ok: false, reason: "The backup file has been removed. Upload or pick it again." };
  if (record.status === "PREVIEWING" || record.status === "IMPORTING") return { ok: false, reason: "An import or preview is running." };
  if (record.status === "UPLOADED") return { ok: false, reason: "Preview the backup before importing it." };
  const report = record.dryRunReport as ReportLike | null;
  if (!report || typeof report !== "object") return { ok: false, reason: "Preview the backup before importing it." };
  if (!Array.isArray(report.blockers)) return { ok: false, reason: "The preview report is incomplete. Preview again." };
  if (report.blockers.length > 0) return { ok: false, reason: "The preview has blockers. Fix them in Oakcloud, then upload a new backup." };
  if (report.schemaCheck?.ok !== true) return { ok: false, reason: "The schema check did not pass. Preview again." };
  return { ok: true };
}
