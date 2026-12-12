import { formatDate, formatRelativeDate } from "@/lib/time/format";
import type { EnvelopeListRow } from "../_components/envelope-list-row";
import { envelopeIdentityLine } from "./envelope-identity-line";
import { followUpLines } from "./follow-up-lines";

type Listed = Omit<EnvelopeListRow, "sentText" | "createdText" | "identity" | "followUpLines" | "completedText">;

// Adds the date text, the identity line and the follow-up lines to each listed envelope. Call this on the server.
export function withRelativeDates(rows: Listed[]): EnvelopeListRow[] {
  const now = new Date();
  return rows.map((row) => ({
    ...row,
    sentText: row.sentAt ? formatRelativeDate(row.sentAt) : "Not sent",
    createdText: formatRelativeDate(row.createdAt),
    identity: envelopeIdentityLine(row),
    followUpLines: followUpLines(row, now),
    completedText: row.completedAt ? formatDate(row.completedAt) : null,
  }));
}
