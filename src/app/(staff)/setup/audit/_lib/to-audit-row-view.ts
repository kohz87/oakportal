import type { PillTone } from "@/components/ui";
import type { AuditPageFilter } from "@/server/audit-log/schemas";
import { formatDateTime } from "@/lib/time/format";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";
import { auditHref } from "./audit-href";
import { plainAuditSummary } from "@/lib/labels/plain-audit-summary";
import { actionTone } from "./audit-action-tone";

export interface AuditListRow {
  id: string;
  at: Date;
  actorName: string;
  channel: string;
  resource?: string;
  action: string;
  summary: string;
}

export interface AuditRowView {
  id: string;
  time: string;
  action: string;
  tone: PillTone;
  summary: string;
  actor: string;
  source: string;
  viaMcp: boolean;
  href: string;
}

// The list row as the table shows it: text, the pill tone of the action, and the link that opens the detail drawer.
export function toAuditRowView(row: AuditListRow, filter: AuditPageFilter): AuditRowView {
  return {
    id: row.id,
    time: formatDateTime(row.at).replace(", ", " "),
    action: row.action,
    tone: actionTone(row.action),
    summary: plainAuditSummary(row.summary),
    actor: row.actorName,
    source: auditChannelLabel(row.channel, row.resource),
    viaMcp: row.channel === "MCP",
    href: auditHref("/setup/audit", filter, { entry: row.id }),
  };
}
