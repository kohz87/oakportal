import type { Metadata } from "next";
import { readSort } from "@/lib/sort/read-sort";
import { readPage } from "@/lib/url/read-page";
import { ActiveFilterChips, ButtonLink, Card, DataTable, describeEmpty, EmptyClear, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { readMailboxStatus } from "@/server/mailbox-sync/read-mailbox-status";
import { loadCompanyChoices } from "../_shared/load-company-choices";
import { CommunicationFilters } from "./_components/CommunicationFilters";
import { LogCommunicationButton } from "./_components/LogCommunicationButton";
import { LoggedCommunicationTable } from "./_components/LoggedCommunicationTable";
import { SyncMailboxButton } from "./_components/SyncMailboxButton";
import { communicationFilterItems } from "./_lib/communication-filter-items";
import { communicationHref } from "./_lib/communication-href";
import { communicationPagerHref } from "./_lib/communication-pager-href";
import { COMMUNICATION_SORT_KEYS } from "./_lib/communication-sort-value";
import { loadLoggedCommunications } from "./_lib/load-logged-communications";
import { loadMatchedEmails } from "./_lib/load-matched-emails";
import { mailboxStatusText } from "./_lib/mailbox-status-text";
import { parseCommunicationFilters } from "./_lib/parse-communication-filters";
import { communicationColumns } from "./_lib/communication-columns";

const PAGE_SIZE = 50;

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
  // Each table has its own page (?emailPage=, ?logPage=). A sort or a filter link carries neither, so both go back to page 1.
  const sort = { current: readSort(rawParams, COMMUNICATION_SORT_KEYS), baseHref: communicationHref(filters), presorted: true };
  const [emailPage, logPage] = [readPage(rawParams.emailPage), readPage(rawParams.logPage)];
  const ctx = await requireCtx();
  // Without companies:read the company list is not loaded, so the company filter, the company select and the links are left out.
  const canReadCompanies = await hasPermission(ctx, "companies", "read");
  const canOpenSetup = await hasPermission(ctx, "connectors", "update");
  const canSync = await hasPermission(ctx, "communication", "create");
  const mailbox = await readMailboxStatus(ctx);
  const scope = canReadCompanies ? filters : { ...filters, companyId: undefined };
  // Emails and logged calls are asked for separately, each in its own query and with its own pages.
  const wantsEmails = !filters.channel || filters.channel === "EMAIL_CHANNEL";
  const wantsLog = filters.channel !== "EMAIL_CHANNEL";
  const [mail, log, companies] = await Promise.all([
    wantsEmails ? loadMatchedEmails(ctx, scope, { sort: sort.current, page: emailPage, size: PAGE_SIZE }) : Promise.resolve(null),
    wantsLog ? loadLoggedCommunications(ctx, scope, { sort: sort.current, page: logPage, size: PAGE_SIZE }) : Promise.resolve(null),
    loadCompanyChoices(ctx, [filters.companyId]),
  ]);
  const companyOptions = companies;
  const emails = mail?.rows ?? [];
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
          <Pager page={mail?.page ?? 1} pageSize={PAGE_SIZE} total={mail?.total ?? 0} baseHref={communicationPagerHref(filters, sort.current, { param: "logPage", page: log?.page ?? 1 })} pageParam="emailPage" noun={["email", "emails"]} label="Email pages" scroll={false} />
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
          <Pager page={log?.page ?? 1} pageSize={PAGE_SIZE} total={log?.total ?? 0} baseHref={communicationPagerHref(filters, sort.current, { param: "emailPage", page: mail?.page ?? 1 })} pageParam="logPage" noun={["entry", "entries"]} label="Log pages" scroll={false} />
        </section>
      </div>
    </>
  );
}
