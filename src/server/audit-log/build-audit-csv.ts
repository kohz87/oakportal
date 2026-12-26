import { plainAuditSummary } from "@/lib/labels/plain-audit-summary";
import { shownCode } from "@/lib/labels/shown-code";
import { formatDateTime } from "@/lib/time/format";
import { escapeCsvCell } from "./escape-csv-cell";

export interface AuditCsvRow {
  at: Date;
  actorName: string;
  actorType: string;
  channel: string;
  action: string;
  resource: string;
  resourceId: string | null;
  summary: string;
  proposalId: string | null;
}

const HEADER = ["Time", "Actor", "Actor type", "Channel", "Action", "Resource", "Resource id", "Summary", "Proposal"];

// The audit rows as CSV text. No before or after values are included.
export function buildAuditCsv(rows: readonly AuditCsvRow[]): string {
  const lines = rows.map((row) => [
    formatDateTime(row.at),
    row.actorName,
    row.actorType,
    row.channel,
    shownCode(row.action),
    shownCode(row.resource),
    row.resourceId ?? "",
    plainAuditSummary(row.summary),
    row.proposalId ?? "",
  ]);
  return [HEADER, ...lines].map((cells) => cells.map(escapeCsvCell).join(",")).join("\r\n") + "\r\n";
}
