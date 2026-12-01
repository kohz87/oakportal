import type { Metadata } from "next";
import { ActiveFilterChips, DataTable, describeEmpty, EmptyClear, PageHead, type DataColumn } from "@/components/ui";
import { Pill } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { formatDate } from "@/lib/time/format";
import { listRates } from "@/server/fx/list-rates";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";
import { AddRateButton } from "./_components/AddRateButton";
import { DefaultSourceCard } from "./_components/DefaultSourceCard";
import { RateFilters } from "./_components/RateFilters";
import { RateRowActions } from "./_components/RateRowActions";
import { SyncButtons } from "./_components/SyncButtons";
import { formatRate } from "./_lib/format-rate";
import { parseRateFilters } from "./_lib/parse-rate-filters";
import { rateFilterItems } from "./_lib/rate-filter-items";

export const metadata: Metadata = { title: "Exchange rates · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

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
  { key: "inverseRate", label: "Inverse", numeric: true, render: (rate) => formatRate(rate.inverseRate) },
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
  const filters = parseRateFilters(await searchParams);
  const rates = await listRates(ctx, {
    currency: filters.currency || undefined,
    source: filters.source,
    from: filters.from || undefined,
    to: filters.to || undefined,
  });
  const filterItems = rateFilterItems(filters);
  const empty = describeEmpty({
    noun: "rates",
    filters: filterItems.map((item) => item.label),
    firstRun: { title: "No rates yet", hint: "Sync the MAS rates or add a manual rate." },
  });
  return (
    <>
      <PageHead
        title="Exchange rates"
        subtitle="MAS rates and manual overrides used for home-currency conversion"
        actions={
          <>
            <SyncButtons />
            <AddRateButton />
            <RateFilters filters={filters} />
          </>
        }
      />
      <DefaultSourceCard />
      {filters.rangeMessage ? <p className="form-error" role="alert">{filters.rangeMessage} The dates were not applied.</p> : null}
      <section className="card">
        <ActiveFilterChips items={filterItems} clearHref="/money/fx" />
        <DataTable
          columns={COLUMNS}
          rows={rates}
          rowKey={(rate) => rate.id}
          emptyText={empty.title}
          emptyHint={empty.hint}
          emptyAction={<EmptyClear empty={empty} href="/money/fx" />}
        />
      </section>
    </>
  );
}
