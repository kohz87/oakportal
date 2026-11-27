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

// Communication (mockup): the "Matched emails" table (subject, company, from, received) beside the Mailbox settings
// card, emails only and with the subject alone. The call, meeting and note log is its own card underneath: its
// filters sit in the Filter menu and apply on change, and logging one is the button in that card's header. Sync now and the mailbox settings are deferred (DECISIONS.md).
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
  const emails = toCommunicationRows(communications.filter((item) => item.channel === "EMAIL_CHANNEL"), names, senders);
  const logged = toCommunicationRows(communications.filter((item) => item.channel !== "EMAIL_CHANNEL"), names, senders);

  return (
    <>
      <PageHead
        title="Communication"
        subtitle="Outlook mailbox emails matched to companies"
        actions={<DeferredControl label="Sync now" icon="link" connector="Microsoft Graph" />}
      />
      <div className="row">
        <div className="grow co-stack">
          <section className="card">
            <h2>Matched emails</h2>
            <DataTable
              columns={communicationColumns(canReadCompanies)}
              rows={emails}
              rowKey={(row) => row.id}
              emptyText="No matched emails yet"
              emptyHint="Emails from the mailbox appear here once the connector is on."
            />
          </section>
          <section className="card">
            <div className="card-h">
              <div className="stack">
                <h2>Calls, meetings and notes</h2>
                <span className="s">Logged by the team against companies</span>
              </div>
              <span className="acts">
                <CommunicationFilters companies={companyOptions ?? undefined} filters={filters} />
                {companyOptions ? <LogCommunicationButton companies={companyOptions} /> : null}
              </span>
            </div>
            <DataTable
              columns={communicationColumns(canReadCompanies, true)}
              rows={logged}
              rowKey={(row) => row.id}
              emptyText="Nothing logged yet"
              emptyHint="Log a call, meeting or note against a company."
            />
          </section>
        </div>
        <aside className="side-col">
          <MailboxSettingsCard />
        </aside>
      </div>
    </>
  );
}
