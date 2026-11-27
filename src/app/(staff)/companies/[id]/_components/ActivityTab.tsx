import { ButtonLink, Card, EmptyState, ListRow, Pill } from "@/components/ui";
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
  const views = rows.map(toAuditRowView);
  return (
    <Card title="Activity" subtitle="Everything that happened to this company">
      <div className="acts">
        <ButtonLink href={"/companies/" + companyId + "/audit"} size="sm" icon="eye">
          Full audit history
        </ButtonLink>
      </div>
      <div className="list">
        {views.map((row) => (
          <ListRow
            key={row.id}
            title={row.what}
            subtitle={row.when + " · " + row.who + " · " + row.through}
            right={<Pill tone={row.tone}>{row.actionLabel}</Pill>}
          />
        ))}
        {views.length === 0 ? <div className="empty">No activity yet</div> : null}
      </div>
    </Card>
  );
}
