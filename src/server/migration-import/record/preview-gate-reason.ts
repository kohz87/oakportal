import type { OakcloudImportRow } from "./import-record-types";

// The reason a preview is missing, or null when the row has a file that may be previewed.
export function previewGateReason(record: Pick<OakcloudImportRow, "status" | "storedPath">): string | null {
  if (record.storedPath === null) return "This import has no file. Upload or pick a backup first.";
  if (record.status === "PREVIEWING" || record.status === "IMPORTING") return "An import or preview is already running.";
  if (record.status === "DONE") return "This import already finished. Upload the backup again to preview it.";
  return null;
}
