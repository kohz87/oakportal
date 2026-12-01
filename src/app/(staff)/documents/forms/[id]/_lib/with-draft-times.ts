import { formatRelativeDateTime } from "@/lib/time/format";
import { formatExpiryDate } from "../../_lib/format-expiry-date";
import type { DraftRow } from "@/server/forms/list-drafts";

export type DraftTableRow = Omit<DraftRow, "lastSavedAt" | "expiresAt"> & { lastSavedText: string; expiresText: string; lastSavedAtMs: number; expiresAtMs: number };

// Adds the date text to each saved draft. Call this on the server, so the browser never formats a date (Singapore time, no mismatch).
export function withDraftTimes(rows: DraftRow[]): DraftTableRow[] {
  return rows.map(({ lastSavedAt, expiresAt, ...row }) => ({
    ...row,
    lastSavedText: formatRelativeDateTime(lastSavedAt),
    expiresText: formatExpiryDate(expiresAt),
    lastSavedAtMs: lastSavedAt.getTime(),
    expiresAtMs: expiresAt.getTime(),
  }));
}
