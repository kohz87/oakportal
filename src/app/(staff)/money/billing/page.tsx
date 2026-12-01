import type { Metadata } from "next";
import { Suspense } from "react";
import { ActiveFilterChips, ButtonLink, describeEmpty, EmptyClear, EmptyState, InlineSearch, PageHead, type SelectOption } from "@/components/ui";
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
import { billingClearHref } from "./_lib/billing-clear-href";
import { billingFilterItems } from "./_lib/billing-filter-items";
import { billingParams } from "./_lib/billing-href";
import { billingRangeMessage } from "./_lib/billing-range-message";
import { readBillingFilter } from "./_lib/read-billing-filter";

export const metadata: Metadata = { title: "Billing · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Billing occurrences from active services and their fee lines: the coverage banner, status tabs, the table, and the
// side cards for work outside the engagement and the accounting export.
export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const parsed = readBillingFilter(params);
  const rangeMessage = billingRangeMessage(params);
  const ctx = await requireCtx();
  const filter = { ...parsed, companyId: parsed.companyId ?? (await readCompanyScope(ctx)) };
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
    firstRun: { title: "No billing to show", hint: "Billing comes from the fee lines on client services. If you have some, try another tab or the company selector." },
  });
  const exportHref = "/money/billing/export?" + billingParams(filter).toString();
  // The provider is keyed on the tab and filters (company scope included), so ticked rows never carry over to a view where they are not on screen.
  return (
    <BillingSelectionProvider key={billingParams(filter).toString()}>
      <PageHead
        title="Billing"
        subtitle="Billing occurrences from active services and their fee lines"
        actions={
          <>
            <ButtonLink href={exportHref} prefetch={false}>Export CSV</ButtonLink>
            <MarkBilledButton defaultBilledDate={today} />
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
            rows={list.items}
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
        </section>
        <aside className="side-col">
          <OutsideEngagementCard rows={outside} />
          <AccountingSystemCard />
        </aside>
      </div>
    </BillingSelectionProvider>
  );
}
