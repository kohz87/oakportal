import type { Metadata } from "next";
import { DataTable, PageHead, type DataColumn } from "@/components/ui";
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
import { parseRateFilters } from "./_lib/parse-rate-filters";

export const metadata: Metadata = { title: "Exchange rates · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const COLUMNS: readonly DataColumn<ExchangeRateDto>[] = [
  {
    key: "sourceCurrency",
    label: "Currency",
    width: "nowrap",
    render: (rate) => (
      <>
        <b>{rate.sourceCurrency}</b> to SGD
      </>
    ),
  },
  { key: "rate", label: "Rate", numeric: true },
  { key: "inverseRate", label: "Inverse", numeric: true },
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
  return (
    <>
      <PageHead
        breadcrumb="Money"
        title="Exchange rates"
        subtitle="MAS rates and manual overrides used for home-currency conversion"
        actions={
          <>
            <SyncButtons />
            <AddRateButton />
          </>
        }
      />
      <DefaultSourceCard />
      <section className="card">
        <RateFilters filters={filters} />
        <DataTable
          columns={COLUMNS}
          rows={rates}
          rowKey={(rate) => rate.id}
          rowActions={(rate) => (rate.isManual ? <RateRowActions rate={rate} /> : null)}
          emptyText="No rates match these filters"
          emptyHint="Change the filters or add a manual rate."
        />
      </section>
    </>
  );
}
