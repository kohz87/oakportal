import type { Metadata } from "next";
import { Suspense } from "react";
import { ActiveFilterChips, ButtonLink, DataTable, describeEmpty, EmptyClear, EmptyState, InlineSearch, PageHead, Pager, Pill, TableToolbar, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { dateText } from "@/lib/labels/date-text";
import { clampPage } from "@/lib/sort/clamp-page";
import { readSort } from "@/lib/sort/read-sort";
import { withSortParams } from "@/lib/sort/with-sort-params";
import { readPage } from "@/lib/url/read-page";
import { countAgreements } from "@/server/agreements/count-agreements";
import { AGREEMENTS_PAGE_SIZE, AGREEMENTS_SORT_LIMIT, listAgreements } from "@/server/agreements/list-agreements";
import type { AgreementListRow } from "@/server/agreements/agreement-list-row";
import { AgreementFilters } from "./_components/AgreementFilters";
import { agreementFilterItems } from "./_lib/agreement-filter-items";
import { agreementStatusView } from "./_lib/agreement-status-view";
import { agreementsListHref } from "./_lib/agreements-list-href";
import { parseAgreementFilters } from "./_lib/parse-agreement-filters";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { CompanyScopeChip } from "../../_shared/CompanyScopeChip";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { optionLabel } from "../../_shared/option-label";
import { readCompanyScope } from "../../_shared/read-company-scope";

export const metadata: Metadata = { title: "Agreements · Oakportal" };

const SORT_KEYS = ["companyName", "title", "status", "agreementDate", "effectiveDate", "renewalDate", "itemCount"] as const;

const COLUMNS: DataColumn<AgreementListRow>[] = [
  { key: "companyName", label: "Company", render: (row) => <b>{row.companyName}</b> },
  { key: "title", label: "Engagement letter" },
  {
    key: "status",
    label: "Status",
    render: (row) => {
      const view = agreementStatusView(row.status, row.activatedAt);
      return <Pill tone={view.tone}>{view.label}</Pill>;
    },
  },
  { key: "agreementDate", label: "Dated", width: "nowrap", render: (row) => dateText(row.agreementDate) },
  { key: "effectiveDate", label: "Effective", width: "nowrap", render: (row) => (row.effectiveDate ? dateText(row.effectiveDate) : "Not yet") },
  { key: "renewalDate", label: "Renews", width: "nowrap", render: (row) => (row.renewalDate ? dateText(row.renewalDate) : "—") },
  { key: "itemCount", label: "Services", numeric: true, width: "nowrap" },
];

// Every service agreement in the workspace, or those of the company picked in the header: search by company or letter, sort by any
// column, filter by status or renewing soon, open one, or start a new one.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const filters = parseAgreementFilters(params);
  const { q } = filters;
  const ctx = await requireCtx();
  if (!(await hasPermission(ctx, "billing", "read"))) {
    return <EmptyState title="You cannot see agreements" description="Ask an administrator for billing access." />;
  }
  const companyId = await readCompanyScope(ctx);
  const sort = readSort(params, SORT_KEYS);
  const query = { q, companyId, status: filters.status, renewing: filters.renewing };
  const [count, canCreate] = await Promise.all([countAgreements(ctx, query), hasPermission(ctx, "billing", "create")]);
  // A column sort reads at most AGREEMENTS_SORT_LIMIT agreements, so the pages stop there.
  const total = sort ? Math.min(count, AGREEMENTS_SORT_LIMIT) : count;
  const page = clampPage(readPage(params.page), total, AGREEMENTS_PAGE_SIZE);
  const rows = await listAgreements(ctx, { ...query, page, sort });
  const companies = companyId ? await loadCompanyChoices(ctx, [companyId]) : null;
  const companyLabel = companyId ? optionLabel(companies, companyId) : null;
  const items = agreementFilterItems(filters);
  const empty = describeEmpty({
    noun: "agreements",
    search: q,
    filters: [...(companyLabel ? [companyLabel] : []), ...items.map((item) => item.label)],
    firstRun: { title: "No service agreements yet", hint: "Start one with New agreement. It sets up the engagement letter, the services and their fees." },
  });
  return (
    <>
      <PageHead
        title="Agreements"
        subtitle="Service agreements and engagement letters for your clients"
        actions={canCreate ? <ButtonLink href="/money/agreements/new" variant="primary" icon="plus">New agreement</ButtonLink> : null}
      />
      {companyLabel ? <CompanyScopeChip label={companyLabel} next={agreementsListHref(filters)} /> : null}
      <section className="card">
        <div className="stack">
          <TableToolbar
            search={
              <Suspense fallback={null}>
                <InlineSearch maxLength={200} placeholder="Search company or letter" />
              </Suspense>
            }
            more={<AgreementFilters filters={filters} />}
          />
          <ActiveFilterChips items={items} clearHref={agreementsListHref({ q })} />
          <DataTable
            columns={COLUMNS}
            rows={rows}
            rowKey={(row) => row.id}
            rowHref={(row) => "/money/agreements/" + row.id}
            sort={{ current: sort, baseHref: agreementsListHref(filters), presorted: true }}
            emptyText={empty.title}
            emptyHint={empty.hint}
            emptyAction={<EmptyClear empty={empty} href={companyId ? clearCompanyScopeHref("/money/agreements") : "/money/agreements"} />}
          />
          <Pager page={page} pageSize={AGREEMENTS_PAGE_SIZE} total={total} more={sort ? count > AGREEMENTS_SORT_LIMIT : false} baseHref={withSortParams(agreementsListHref(filters), sort)} noun={["agreement", "agreements"]} label="Agreement pages" />
          {sort && count > AGREEMENTS_SORT_LIMIT ? <p className="foot-note">Sorting covers the newest {AGREEMENTS_SORT_LIMIT.toLocaleString("en-SG")} agreements. Search or filter to narrow them down.</p> : null}
        </div>
      </section>
    </>
  );
}
