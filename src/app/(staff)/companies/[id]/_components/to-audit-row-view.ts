import type { PillTone } from "@/components/ui";
import { formatRelativeDateTime } from "@/lib/time/format";
import { auditActionTone } from "@/lib/labels/audit-action-tone";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";
import type { AuditRowInput } from "./audit-row-input";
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
};

// Table row for one audit entry: the time, the action in words, what changed, who and how.
export function toAuditRowView(row: AuditRowInput): AuditRowView {
  return {
    id: row.id,
    when: formatRelativeDateTime(row.at),
    actionLabel: auditActionWord(row.action),
    tone: auditActionTone(row.action, row.kind),
    what: row.summary,
    who: row.actorName,
    through: auditChannelLabel(row.channel),
    channel: row.channel,
  };
}
