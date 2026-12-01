import type { PillTone } from "@/components/ui";
import { formatRelativeDateTime } from "@/lib/time/format";
import { auditActionTone } from "@/lib/labels/audit-action-tone";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";
import type { AuditRowInput } from "./audit-row-input";
import { formatAuditWhen } from "./format-audit-when";
import { plainAuditSummary } from "@/lib/labels/plain-audit-summary";
import { auditActionWord } from "@/lib/labels/audit-action-word";

export type AuditRowView = {
  id: string;
  when: string;
  actionLabel: string;
  tone: PillTone;
  what: string;
  who: string;
  through: string;
  /** The raw channel key, so the table can show MCP as a pill. */
  channel: string;
  /** The kind of change (change, docs, sign, agent): what "Through" shows for a portal entry. */
  kind: string;
};

// Table row for one audit entry: the time, the action in words, what changed, who and how.
// The history tables show the time in full ("25 Nov 2026 11:24"); the Activity list keeps it relative.
export function toAuditRowView(row: AuditRowInput, absolute = false): AuditRowView {
  return {
    id: row.id,
    when: absolute ? formatAuditWhen(row.at) : formatRelativeDateTime(row.at),
    actionLabel: auditActionWord(row.action),
    tone: auditActionTone(row.action, row.kind),
    what: plainAuditSummary(row.summary),
    who: row.actorName,
    through: auditChannelLabel(row.channel),
    channel: row.channel,
    kind: row.kind,
  };
}
