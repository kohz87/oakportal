import { formatRelativeDateTime } from "@/lib/time/format";
import type { DraftRow } from "@/server/forms/list-drafts";

export type DraftTableRow = Omit<DraftRow, "lastSavedAt" | "expiresAt"> & { lastSavedText: string; expiresText: string };

// Adds the date text to each saved draft. Call this on the server, so the browser never formats a date (Singapore time, no mismatch).
export function withDraftTimes(rows: DraftRow[]): DraftTableRow[] {
  return rows.map(({ lastSavedAt, expiresAt, ...row }) => ({
    ...row,
    lastSavedText: formatRelativeDateTime(lastSavedAt),
    expiresText: formatRelativeDateTime(expiresAt),
  }));
}
