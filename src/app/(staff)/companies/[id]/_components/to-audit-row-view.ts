import type { PillTone } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import { auditActionTone } from "@/lib/labels/audit-action-tone";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";
import type { AuditRowInput } from "./audit-row-input";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

export type AuditRowView = {
  id: string;
  when: string;
  actionLabel: string;
  tone: PillTone;
  what: string;
  who: string;
  through: string;
};

// Table row for one audit entry: the time, the action in words, what changed, who and how.
export function toAuditRowView(row: AuditRowInput): AuditRowView {
  return {
    id: row.id,
    when: formatDateTime(row.at),
    actionLabel: humanizeEnum(row.action),
    tone: auditActionTone(row.action, row.kind),
    what: row.summary,
    who: row.actorName,
    through: auditChannelLabel(row.channel),
  };
}
