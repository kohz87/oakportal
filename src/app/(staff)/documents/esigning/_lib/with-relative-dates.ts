import { formatRelativeDate } from "@/lib/time/format";
import type { EnvelopeListRow } from "../_components/envelope-list-row";

type Listed = Omit<EnvelopeListRow, "sentText" | "createdText">;

// Adds the relative date text to each listed envelope. Call this on the server.
export function withRelativeDates(rows: Listed[]): EnvelopeListRow[] {
  return rows.map((row) => ({
    ...row,
    sentText: row.sentAt ? formatRelativeDate(row.sentAt) : "Not sent",
    createdText: formatRelativeDate(row.createdAt),
  }));
}
