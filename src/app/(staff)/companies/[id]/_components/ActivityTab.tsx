import { ButtonLink, Card, EmptyState } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listAuditForCompany } from "@/server/audit-history/list-audit-for-company";
import { AuditRowsTable } from "./AuditRowsTable";
import type { AuditRowInput } from "./audit-row-input";

export interface ActivityTabProps {
  companyId: string;
  ctx: Ctx;
}

// The latest 20 audit entries for the company. The full history is on its own page.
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
  return (
    <Card
      title="Activity"
      subtitle="The latest 20 changes"
      actions={
        <ButtonLink href={"/companies/" + companyId + "/audit"} size="sm" icon="eye">
          Full audit history
        </ButtonLink>
      }
    >
      <AuditRowsTable rows={rows} emptyText="No activity yet" />
    </Card>
  );
}
