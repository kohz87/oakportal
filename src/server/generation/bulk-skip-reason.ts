// Why a bulk action leaves one document alone, by its status, or null when the action applies to it.
export type BulkGeneratedAction = "finalise" | "archive" | "unarchive" | "delete";

export function bulkSkipReason(action: BulkGeneratedAction, status: string): string | null {
  if (action === "finalise") {
    if (status === "FINALIZED") return "already finalized";
    if (status === "ARCHIVED") return "archived";
    return null;
  }
  if (action === "archive") return status === "ARCHIVED" ? "already archived" : null;
  if (action === "unarchive") return status === "ARCHIVED" ? null : "not archived";
  return null;
}
