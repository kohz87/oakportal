import { PAGE_LIMIT_CODE } from "@/lib/graph/graph-constants";
import { GraphError } from "@/lib/graph/graph-error";
import { FAILED_TEXT, FORBIDDEN_TEXT } from "./mailbox-sync-constants";

// The short plain text kept for a folder whose round failed. Only the Graph status is added, and not when Microsoft sent none (the page limit).
export function folderFailureText(err: unknown): string {
  if (!(err instanceof GraphError)) return FAILED_TEXT;
  if (err.status === 403) return FORBIDDEN_TEXT;
  return err.code === PAGE_LIMIT_CODE ? FAILED_TEXT : FAILED_TEXT + " (Microsoft Graph " + err.status + ")";
}
