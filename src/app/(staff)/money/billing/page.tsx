import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActiveFilterChips, ButtonLink, describeEmpty, EmptyClear, EmptyState, InlineSearch, PageHead, Pager, withSort, type SelectOption } from "@/components/ui";
import { readSort } from "@/lib/sort/read-sort";
import { sortRows } from "@/lib/sort/sort-rows";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { readPage } from "@/lib/url/read-page";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { listBillingOccurrences } from "@/server/billing/list/list-billing-occurrences";
import { listBillingFamilies } from "@/server/billing/list/list-billing-families";
import { listBillingCoverage } from "@/server/billing/coverage/list-billing-coverage";
import { listOutsideEngagement } from "@/server/billing/outside/list-outside-engagement";
import { AccountingSystemCard } from "./_components/AccountingSystemCard";
import { BillingCoverageBanner } from "./_components/BillingCoverageBanner";
import { BillingSearchForm } from "./_components/BillingSearchForm";
import { BillingSelectionProvider } from "./_components/BillingSelectionProvider";
import { BillingStatusTabs } from "./_components/BillingStatusTabs";
import { BillingTable } from "./_components/BillingTable";
import { MarkBilledButton } from "./_components/MarkBilledButton";
import { OutsideEngagementCard } from "./_components/OutsideEngagementCard";
import { CompanyScopeChip } from "../../_shared/CompanyScopeChip";
import { optionLabel } from "../../_shared/option-label";
import { readCompanyScope } from "../../_shared/read-company-scope";
import { billingAllCompaniesHref } from "./_lib/billing-all-companies-href";
import { billingClearHref } from "./_lib/billing-clear-href";
import { billingEmptyCopy } from "./_lib/billing-empty-copy";
import { billingFilterItems } from "./_lib/billing-filter-items";
import { billingParams } from "./_lib/billing-href";
import { BILLING_PAGE_SIZE, BILLING_SORT_KEYS } from "./_lib/billing-sort-keys";
import { billingSortValue } from "./_lib/billing-sort-value";
import { billingViewKey } from "./_lib/billing-view-key";
import { billingTotalsLabel } from "./_lib/billing-totals-label";
import { billingTotalsNote } from "./_lib/billing-totals-note";
import { billingTotalsText } from "./_lib/billing-totals-text";
import { billingRangeMessage } from "./_lib/billing-range-message";
import { readBillingFilter } from "./_lib/read-billing-filter";

export const metadata: Metadata = { title: "Billing · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Fees to bill from active services and their fee lines: the coverage banner, status tabs, the table, and the
// side cards for work outside the engagement and the accounting export.
export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const parsed = readBillingFilter(params);
  const rangeMessage = billingRangeMessage(params);
  const ctx = await requireCtx();
  const scopeId = await readCompanyScope(ctx);
  // "All companies" in the filter also clears the top-bar company, or the page would fall back to it.
  const clearScope = billingAllCompaniesHref(params, scopeId);
  if (clearScope) redirect(clearScope);
  const filter = { ...parsed, companyId: parsed.companyId ?? scopeId };
  if (!(await hasPermission(ctx, "billing", "read"))) {
    return <EmptyState title="You cannot see billing" description="Ask an administrator for billing access." />;
  }
  const today = singaporeDayKey(new Date());
  const [list, banner, outside, companies, families] = await Promise.all([
    listBillingOccurrences(ctx, filter),
    listBillingCoverage(ctx),
    listOutsideEngagement(ctx, today),
    loadCompanyChoices(ctx, [filter.companyId]),
    listBillingFamilies(ctx),
  ]);
  const companyOptions: SelectOption[] | null = companies;
  const filterItems = billingFilterItems(filter);
  const clearHref = billingClearHref(filter);
  const empty = describeEmpty({
    noun: "billing lines",
    search: filter.q,
    filters: [...(filter.companyId ? [optionLabel(companyOptions, filter.companyId)] : []), ...filterItems.map((item) => item.label)],
    firstRun: billingEmptyCopy(filter.tab ?? "open", list.counts),
  });
  const exportHref = "/money/billing/export?" + billingParams(filter).toString();
  // The sort covers the whole list; the table shows one page of it, with the total of the amounts under it.
  const sort = readSort(params, BILLING_SORT_KEYS);
  const listHref = "/money/billing?" + billingParams(filter).toString();
  const sorted = sortRows(list.items, sort, billingSortValue);
  const page = readPage(params.page);
  const pageRows = paginateRows(sorted, page, BILLING_PAGE_SIZE);
  // The list is capped when more lines match than were loaded; the totals and the pager then say so.
  const matching = Math.max(list.counts[filter.tab ?? "open"] ?? 0, sorted.length);
  // Nothing on the Waived or Cancelled tab is ever owed, so they have no totals row or note.
  const neverOwed = filter.tab === "waived" || filter.tab === "cancelled";
  const leftOut = pageRows.some((row) => row.status === "WAIVED" || row.status === "CANCELLED");
  const totalsNote = neverOwed ? null : billingTotalsNote(sorted.length, matching, BILLING_PAGE_SIZE, billingTotalsText(sorted));
  // The provider is keyed on the tab, filters (company scope included), sort and page, so ticked rows never carry over to a view where they are not on screen.
  return (
    <BillingSelectionProvider key={billingViewKey(listHref, sort, page)}>
      <PageHead
        title="Billing"
        subtitle="Fees to bill from active services and their fee lines"
        actions={
          <>
            <ButtonLink href={exportHref} prefetch={false}>Export CSV</ButtonLink>
            <MarkBilledButton defaultBilledDate={today} rows={pageRows} openElsewhere={(filter.tab ?? "open") !== "open" && list.counts.open > 0} />
          </>
        }
      />
      <BillingCoverageBanner banner={banner} />
      {filter.companyId ? (
        <CompanyScopeChip
          label={optionLabel(companyOptions, filter.companyId)}
          next={"/money/billing?" + billingParams({ ...filter, companyId: undefined }).toString()}
        />
      ) : null}
      {rangeMessage ? <p className="form-error" role="alert">{rangeMessage} The dates were not applied.</p> : null}
      <div className="tools">
        <BillingStatusTabs tab={filter.tab ?? "open"} counts={list.counts} filter={filter} />
      </div>
      <div className="row">
        <section className="card grow billing-main">
          <BillingTable
            rows={pageRows}
            sort={{ current: sort, baseHref: listHref, presorted: true }}
            totals={neverOwed ? undefined : { amountLabel: billingTotalsText(pageRows) }}
            totalsLabel={neverOwed ? undefined : billingTotalsLabel(pageRows.length, sorted.length, matching, leftOut)}
            emptyText={empty.title}
            emptyHint={empty.hint}
            emptyAction={<EmptyClear empty={empty} href={clearHref} />}
            filtersLine={<ActiveFilterChips items={filterItems} clearHref={billingClearHref(filter, true)} />}
            search={
              <Suspense fallback={null}>
                <InlineSearch maxLength={200} placeholder="Search company or fee line" />
              </Suspense>
            }
            more={<BillingSearchForm filter={filter} companies={companyOptions} families={families} />}
          />
          <Pager page={page} pageSize={BILLING_PAGE_SIZE} total={sorted.length} more={matching > sorted.length} baseHref={withSort(listHref, sort)} noun={["billing line", "billing lines"]} />
          {totalsNote ? <p className="foot-note">{totalsNote}</p> : null}
        </section>
        <aside className="side-col">
          <OutsideEngagementCard rows={outside} />
          <AccountingSystemCard />
        </aside>
      </div>
    </BillingSelectionProvider>
  );
}
