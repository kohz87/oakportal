import type { Metadata } from "next";
import { Suspense } from "react";
import { ActiveFilterChips, DataTable, describeEmpty, EmptyClear, InlineSearch, PageHead, Pager, Pill, TableToolbar, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { clampPage } from "@/lib/sort/clamp-page";
import { readSort } from "@/lib/sort/read-sort";
import { withSortParams } from "@/lib/sort/with-sort-params";
import { readPage } from "@/lib/url/read-page";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { formatDate } from "@/lib/time/format";
import { countRates } from "@/server/fx/count-rates";
import { listRates, RATES_PAGE_SIZE } from "@/server/fx/list-rates";
import { loadRateFreshness } from "@/server/fx/load-rate-freshness";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";
import { AddRateButton } from "./_components/AddRateButton";
import { DefaultSourceCard } from "./_components/DefaultSourceCard";
import { RateFilters } from "./_components/RateFilters";
import { RateFreshnessBanner } from "./_components/RateFreshnessBanner";
import { RateViewSwitch } from "./_components/RateViewSwitch";
import { RateRowActions } from "./_components/RateRowActions";
import { SYNC_UNAVAILABLE_REASON, SyncButtons } from "./_components/SyncButtons";
import { formatRate } from "./_lib/format-rate";
import { parseRateFilters } from "./_lib/parse-rate-filters";
import { rateFilterItems } from "./_lib/rate-filter-items";
import { rateFiltersHref } from "./_lib/rate-filters-href";

export const metadata: Metadata = { title: "Exchange rates · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SORT_KEYS = ["sourceCurrency", "rate", "inverseRate", "sourceLabel", "rateDayKey"] as const;

const COLUMNS: readonly DataColumn<ExchangeRateDto>[] = [
  {
    key: "sourceCurrency",
    label: "Currency",
    width: "nowrap",
    render: (rate) =>
      rate.isManual ? (
        <RateRowActions rate={rate} />
      ) : (
        <span>
          <b>{rate.sourceCurrency}</b> to SGD
        </span>
      ),
  },
  { key: "rate", label: "Rate", numeric: true, render: (rate) => formatRate(rate.rate) },
  { key: "inverseRate", label: "Inverse", numeric: true, render: (rate) => formatRate(rate.inverseRate, 4) },
  {
    key: "sourceLabel",
    label: "Source",
    width: "nowrap",
    render: (rate) => <Pill tone={rate.isManual ? "amber" : "green"}>{rate.sourceLabel}</Pill>,
  },
  {
    key: "rateDayKey",
    label: "Rate date",
    width: "nowrap",
    render: (rate) => formatDate(dayKeyToDbDate(rate.rateDayKey)),
  },
];

// Exchange rates to SGD: the default source, the rates table with filters, and the add, edit and delete actions.
export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await requireCtx();
  const params = await searchParams;
  const filters = parseRateFilters(params);
  const query = {
    q: filters.q || undefined,
    currency: filters.currency || undefined,
    source: filters.source,
    from: filters.from || undefined,
    to: filters.to || undefined,
  };
  const sort = readSort(params, SORT_KEYS);
  const [counts, freshness] = await Promise.all([countRates(ctx, query), loadRateFreshness(ctx)]);
  const total = filters.view === "latest" ? counts.latest : counts.all;
  const page = clampPage(readPage(params.page), total, RATES_PAGE_SIZE);
  const rates = await listRates(ctx, { ...query, view: filters.view, page, sort: sort?.key, dir: sort?.dir });
  const baseHref = rateFiltersHref(filters);
  const filterItems = rateFilterItems(filters);
  const empty = describeEmpty({
    noun: "rates",
    search: filters.q,
    filters: filterItems.map((item) => item.label),
    firstRun: { title: "No rates yet", hint: "Add a manual rate." },
  });
  return (
    <>
      <PageHead
        title="Exchange rates"
        subtitle="MAS rates and manual overrides used for conversion to Singapore dollars"
        actions={
          <>
            <SyncButtons />
            <AddRateButton />
          </>
        }
      />
      {/* With no MAS rates the banner below says this itself. */}
      {freshness.latestMasDayKey ? <p className="foot-note">{SYNC_UNAVAILABLE_REASON}</p> : null}
      <RateFreshnessBanner freshness={freshness} todayDayKey={singaporeDayKey(new Date())} />
      <DefaultSourceCard />
      {filters.rangeMessage ? <p className="form-error" role="alert">{filters.rangeMessage} The dates were not applied.</p> : null}
      <section className="card">
        <div className="stack">
        <TableToolbar
          search={
            <Suspense fallback={null}>
              <InlineSearch maxLength={100} placeholder="Search currency or source" />
            </Suspense>
          }
          filters={<RateViewSwitch filters={filters} allCount={counts.all} latestCount={counts.latest} />}
          more={<RateFilters filters={filters} />}
        />
        <ActiveFilterChips items={filterItems} clearHref="/money/fx" />
        <DataTable
          columns={COLUMNS}
          rows={rates}
          rowKey={(rate) => rate.id}
          sort={{ current: sort, baseHref, presorted: true }}
          emptyText={empty.title}
          emptyHint={empty.hint}
          emptyAction={<EmptyClear empty={empty} href="/money/fx" />}
        />
        <Pager page={page} pageSize={RATES_PAGE_SIZE} total={total} baseHref={withSortParams(baseHref, sort)} noun={["rate", "rates"]} label="Rate pages" />
        </div>
      </section>
    </>
  );
}
