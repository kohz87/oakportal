import { ButtonLink, Card, EmptyState, ListRow, StatusPill } from "@/components/ui";
import { NO_HISTORY_TEXT } from "@/lib/labels/no-history-text";
import { formatDate } from "@/lib/time/format-date";
import { CommunicationLogCard } from "../../../communication/_components/CommunicationLogCard";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listAuditForCompany } from "@/server/audit-history/list-audit-for-company";
import type { AuditRowInput } from "./audit-row-input";
import { toAuditRowView } from "./to-audit-row-view";

export interface ActivityTabProps {
  companyId: string;
  ctx: Ctx;
}

// The Activity tab (mockup): "Everything that happened to this company" as a list, the latest 20 entries, with the
// Full audit history button above it. The complete history is on its own page.
export async function ActivityTab({ companyId, ctx }: ActivityTabProps) {
  let rows: AuditRowInput[] = [];
  try {
    rows = await listAuditForCompany(ctx, { companyId, limit: 20 });
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <section className="card">
          <EmptyState title="You cannot see this history" description={err.message} />
        </section>
      );
    }
    throw err;
  }
  const views = rows.map((row) => toAuditRowView(row));
  // The latest signing envelope is listed here too, as on the Overview, so the two never disagree about whether anything happened.
  const envelope = (await loadIfPermitted(() => listEnvelopes(ctx, { companyId })))?.rows[0];
  return (
    <div className="co-stack">
    <CommunicationLogCard ctx={ctx} companyId={companyId} subtitle="Logged by the team for this company" />
    <Card title="Activity" subtitle="Everything that happened to this company">
      <div className="acts">
        <ButtonLink href={"/companies/" + companyId + "/audit"} size="sm" icon="eye">
          Full audit history
        </ButtonLink>
      </div>
      <div className="list">
        {envelope ? (
          <ListRow
            href={"/documents/esigning/" + envelope.id + "?back=" + encodeURIComponent("/companies/" + companyId + "?tab=activity")}
            title={envelope.title}
            subtitle={envelope.sentAt ? "Sent " + formatDate(envelope.sentAt) : "Not sent yet"}
            right={<StatusPill status={envelope.status} />}
          />
        ) : null}
        {views.map((row) => (
          <ListRow
            key={row.id}
            title={row.what}
            subtitle={row.when + " · " + row.who + " · " + row.through}
          />
        ))}
        {views.length === 0 && !envelope ? <div className="empty">{NO_HISTORY_TEXT}</div> : null}
      </div>
    </Card>
    </div>
  );
}
