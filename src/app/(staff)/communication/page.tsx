import type { Metadata } from "next";
import { DataTable, DeferredControl, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { listCommunications } from "@/server/communication/list-communications";
import { listCompanies } from "@/server/companies/list-companies";
import { CommunicationFilters } from "./_components/CommunicationFilters";
import { LogCommunicationButton } from "./_components/LogCommunicationButton";
import { MailboxSettingsCard } from "./_components/MailboxSettingsCard";
import { parseCommunicationFilters } from "./_lib/parse-communication-filters";
import { communicationColumns } from "./_lib/communication-columns";
import { toCommunicationRows } from "./_lib/to-communication-rows";

export const metadata: Metadata = { title: "Communication · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Communication (mockup): "Matched emails" table (subject, company, from, received) beside the Mailbox settings
// card. The call, meeting and note log stays: its filters sit in the Filter menu and apply on change, and logging
// one is the button in the card header. Sync now and the mailbox settings are deferred (DECISIONS.md).
export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseCommunicationFilters(await searchParams);
  const ctx = await requireCtx();
  // Without companies:read the company list is not loaded, so the company filter, the company select and the links are left out.
  const canReadCompanies = await hasPermission(ctx, "companies", "read");
  const [communications, companies] = await Promise.all([
    listCommunications(ctx, canReadCompanies ? filters : { ...filters, companyId: undefined }),
    canReadCompanies ? listCompanies(ctx, { limit: 500 }) : Promise.resolve(null),
  ]);
  const companyOptions = companies ? companies.rows.map((company) => ({ value: company.id, label: company.name })) : null;
  const names = new Map((companies?.rows ?? []).map((company) => [company.id, company.name] as const));
  const senders = await loadUserNames(ctx, communications.flatMap((item) => (item.fromUserId ? [item.fromUserId] : [])));
  const rows = toCommunicationRows(communications, names, senders);

  return (
    <>
      <PageHead
        title="Communication"
        subtitle="Emails, calls, meetings and notes logged against companies"
        actions={<DeferredControl label="Sync now" icon="link" connector="Microsoft Graph" />}
      />
      <div className="row">
        <section className="card grow">
          <div className="card-h">
            <div className="stack">
              <h2>Matched emails</h2>
              <span className="s">{String(rows.length) + " shown"}</span>
            </div>
            <span className="acts">
              <CommunicationFilters companies={companyOptions ?? undefined} filters={filters} />
              {companyOptions ? <LogCommunicationButton companies={companyOptions} /> : null}
            </span>
          </div>
          <DataTable
            columns={communicationColumns(canReadCompanies)}
            rows={rows}
            rowKey={(row) => row.id}
            emptyText="No communication logged yet"
            emptyHint="Log a call, meeting, note or email against a company."
          />
        </section>
        <aside className="side-col">
          <MailboxSettingsCard />
        </aside>
      </div>
    </>
  );
}
