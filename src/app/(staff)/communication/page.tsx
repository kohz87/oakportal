import type { Metadata } from "next";
import { readSort } from "@/lib/sort/read-sort";
import { ActiveFilterChips, ButtonLink, Card, DataTable, describeEmpty, EmptyClear, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { listCommunications } from "@/server/communication/list-communications";
import { readMailboxStatus } from "@/server/mailbox-sync/read-mailbox-status";
import { loadCompanyChoices } from "../_shared/load-company-choices";
import { loadCompanyNames } from "../_shared/load-company-names";
import { CommunicationFilters } from "./_components/CommunicationFilters";
import { LogCommunicationButton } from "./_components/LogCommunicationButton";
import { LoggedCommunicationTable } from "./_components/LoggedCommunicationTable";
import { SyncMailboxButton } from "./_components/SyncMailboxButton";
import { communicationFilterItems } from "./_lib/communication-filter-items";
import { communicationHref } from "./_lib/communication-href";
import { loadLoggedCommunications } from "./_lib/load-logged-communications";
import { mailboxStatusText } from "./_lib/mailbox-status-text";
import { parseCommunicationFilters } from "./_lib/parse-communication-filters";
import { communicationColumns } from "./_lib/communication-columns";
import { toCommunicationRows } from "./_lib/to-communication-rows";

export const metadata: Metadata = { title: "Communication · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Communication (mockup): the "Matched emails" table (subject, company, from, received), emails only and with the subject alone.
// The call, meeting and note log is its own card underneath, always shown: its filters sit in the Filter menu and apply on change,
// and each entry can be opened, edited and removed. The mailbox settings are in Setup > Connectors (Microsoft 365: Read email). Sync now reads
// the shared mailbox once and needs the permission to create communications; the card says when it was last read and how it went.
export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const rawParams = await searchParams;
  const filters = parseCommunicationFilters(rawParams);
  // One column order for both tables (the keys they share: subject, company, who, when).
  const sort = { current: readSort(rawParams, ["subject", "companyName", "from", "loggedBy", "when"]), baseHref: communicationHref(filters) };
  const ctx = await requireCtx();
  // Without companies:read the company list is not loaded, so the company filter, the company select and the links are left out.
  const canReadCompanies = await hasPermission(ctx, "companies", "read");
  const canOpenSetup = await hasPermission(ctx, "connectors", "update");
  const canSync = await hasPermission(ctx, "communication", "create");
  const mailbox = await readMailboxStatus(ctx);
  const scope = canReadCompanies ? filters : { ...filters, companyId: undefined };
  // Emails and logged calls are asked for separately, each in its own query, so neither list's 100-row limit eats into the other.
  const wantsEmails = !filters.channel || filters.channel === "EMAIL_CHANNEL";
  const wantsLog = filters.channel !== "EMAIL_CHANNEL";
  const [emailItems, log, companies] = await Promise.all([
    wantsEmails ? listCommunications(ctx, { ...scope, channel: "EMAIL_CHANNEL" }) : Promise.resolve([]),
    wantsLog ? loadLoggedCommunications(ctx, scope) : Promise.resolve(null),
    loadCompanyChoices(ctx, [filters.companyId]),
  ]);
  const companyOptions = companies;
  const names = await loadCompanyNames(ctx, [...new Set(emailItems.map((item) => item.companyId))]);
  const senders = await loadUserNames(ctx, emailItems.flatMap((item) => (item.fromUserId ? [item.fromUserId] : [])));
  const emails = toCommunicationRows(emailItems, names, senders);
  const logged = log?.rows ?? [];

  const filterItems = communicationFilterItems(filters, companyOptions);
  const empty = describeEmpty({
    noun: "calls, meetings or notes",
    filters: filterItems.map((item) => item.label),
    firstRun: { title: "Nothing logged yet", hint: "Log a call, meeting or note against a company." },
  });
  return (
    <>
      <PageHead
        title="Communication"
        subtitle="Emails matched to companies, and the calls, meetings and notes your team logged"
        actions={
          <>
            <LogCommunicationButton size="md" companies={companyOptions ?? undefined} />
            {canSync ? <SyncMailboxButton reason={mailbox.configured ? undefined : "Turn on Read the mailbox into Communication and set the shared mailbox in Setup › Connectors"} /> : null}
          </>
        }
      />
      <div className="co-stack">
        <Card title="Matched emails" subtitle={mailboxStatusText(mailbox) ?? undefined}>
          <DataTable
            columns={communicationColumns({ canLinkCompanies: canReadCompanies })}
            rows={emails}
            sort={sort}
            rowKey={(row) => row.id}
            emptyText="No matched emails yet"
            emptyHint={
              mailbox.configured
                ? "Emails to or from an address on a company or one of its contacts appear here after a sync. Other mail is not kept."
                : canOpenSetup
                ? "Email matching is switched off until Read the mailbox into Communication is turned on and the shared mailbox is set in the Microsoft 365 connector. The settings are in Setup › Connectors."
                : "Email matching is switched off until an administrator sets up the Microsoft 365 connector."
            }
            emptyAction={canOpenSetup && !mailbox.configured ? <ButtonLink href="/setup/connectors" size="sm">Open connectors</ButtonLink> : undefined}
          />
        </Card>
        <section className="card">
          <div className="card-h">
            <div className="stack">
              <h2>Calls, meetings and notes</h2>
              <span className="s">Logged by the team against companies</span>
            </div>
            <span className="acts">
              <CommunicationFilters companies={companyOptions ?? undefined} filters={filters} />
            </span>
          </div>
          <ActiveFilterChips items={filterItems} clearHref={communicationHref({})} />
          <LoggedCommunicationTable
            rows={logged}
            sort={sort}
            canLinkCompanies={canReadCompanies}
            canEdit={log?.canEdit ?? false}
            canRemove={log?.canRemove ?? false}
            emptyText={empty.title}
            emptyHint={empty.hint}
            emptyAction={<EmptyClear empty={empty} href={communicationHref({})} />}
          />
        </section>
      </div>
    </>
  );
}
