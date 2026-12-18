import { Card, ListRow, StatusPill } from "@/components/ui";
import { NO_HISTORY_TEXT } from "@/lib/labels/no-history-text";
import { formatDate } from "@/lib/time/format-date";
import { plainAuditSummary } from "@/lib/labels/plain-audit-summary";
import { formatRelativeDateTime } from "@/lib/time/format";
import type { OverviewData } from "./load-overview-data";

export interface SummaryActivityCardProps {
  companyId: string;
  data: OverviewData;
  className?: string;
}

// "Activity" (mockup): the latest signing envelope and the latest changes from the audit trail.
export function SummaryActivityCard({ companyId, data, className }: SummaryActivityCardProps) {
  const envelope = data.envelopes?.rows[0];
  const audit = data.audit ?? [];
  return (
    <Card title="Activity" subtitle="Signing links, agents and staff" className={className}>
      <div className="list">
        {envelope ? (
          <ListRow
            href={"/documents/esigning/" + envelope.id + "?back=" + encodeURIComponent("/companies/" + companyId)}
            title={envelope.title}
            subtitle={(envelope.sentAt ? "Sent " + formatDate(envelope.sentAt) : "Not sent yet")}
            right={<StatusPill status={envelope.status} />}
          />
        ) : null}
        {audit.map((a) => (
          <ListRow key={a.id} title={plainAuditSummary(a.summary)} subtitle={a.actorName + " · " + formatRelativeDateTime(a.at)} />
        ))}
        {!envelope && audit.length === 0 ? <div className="empty">{NO_HISTORY_TEXT}</div> : null}
      </div>
    </Card>
  );
}
