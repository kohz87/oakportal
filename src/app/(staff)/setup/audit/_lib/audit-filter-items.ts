import type { ActiveFilterItem } from "@/components/ui/ActiveFilterChips";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDate } from "@/lib/time/format";
import type { AuditPageFilter } from "@/server/audit-log/schemas";
import { singaporeDayStart } from "@/server/audit-log/singapore-day-start";
import { auditActionTitle } from "./audit-action-title";
import { auditHref } from "./audit-href";
import { AUDIT_SOURCE_CHIPS } from "./audit-source-chips";
import { shownCode } from "@/lib/labels/shown-code";

// The "Filtered by" chips for the audit page, one per active filter. A chip's link drops only its own filter (and the page
// and open entry); the other filters and the sort stay.
export function auditFilterItems(filter: AuditPageFilter): ActiveFilterItem[] {
  const day = (value: string) => {
    const date = singaporeDayStart(value);
    return Number.isNaN(date.getTime()) ? value : formatDate(date);
  };
  const chips: { key: string; label: string }[] = [];
  if (filter.actor) chips.push({ key: "actor", label: "Person: " + filter.actor });
  if (filter.resource) {
    const area = AUDIT_SOURCE_CHIPS.find((chip) => chip.resource === filter.resource)?.label ?? humanizeEnum(shownCode(filter.resource));
    chips.push({ key: "resource", label: "Area: " + area });
  }
  if (filter.action) {
    const action = /^[A-Z0-9_]+$/.test(filter.action) ? auditActionTitle(filter.action) : filter.action;
    chips.push({ key: "action", label: "Action: " + action });
  }
  if (filter.channel) chips.push({ key: "channel", label: "Channel: " + auditChannelLabel(filter.channel) });
  if (filter.from) chips.push({ key: "from", label: "From: " + day(filter.from) });
  if (filter.to) chips.push({ key: "to", label: "To: " + day(filter.to) });
  return chips.map(({ key, label }) => ({
    key,
    label,
    href: auditHref("/setup/audit", filter, { [key]: null, page: null, entry: null }),
  }));
}
