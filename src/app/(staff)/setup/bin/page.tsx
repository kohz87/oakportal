import type { Metadata } from "next";
import { readSort } from "@/lib/sort/read-sort";
import { DataTable, PageHead, Stat, StatRow, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { PurgeAllButton } from "./_components/PurgeAllButton";
import { RestoreItemButton } from "./_components/RestoreItemButton";
import { BIN_STAT_LABEL, BIN_STAT_ORDER } from "./_lib/bin-stat-order";
import { toBinRowView, type BinRowView } from "./_lib/to-bin-row-view";

export const metadata: Metadata = { title: "Recycle bin · Oakportal" };

const COLUMNS: readonly DataColumn<BinRowView>[] = [
  { key: "label", label: "Record", render: (row) => <b>{row.label}</b> },
  { key: "typeLabel", label: "Type" },
  { key: "deletedBy", label: "Deleted by" },
  { key: "deleted", label: "Deleted", width: "nowrap", sortValue: (row) => row.deletedAtMs },
];

const SORT_KEYS = ["label", "typeLabel", "deletedBy", "deleted"];

// Deleted records, newest first. Restore puts a record back; Purge all deletes what can be deleted for good, and a background job removes records older than 30 days.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sort = readSort(await searchParams, SORT_KEYS);
  const ctx = await requireCtx();
  const list = await listDeletedItems(ctx);
  const rows = list.items.map(toBinRowView);
  return (
    <>
      <PageHead
        title="Recycle bin"
        subtitle="Deleted records wait here; restore them or delete them for good"
        actions={<PurgeAllButton empty={rows.length === 0} />}
      />
      <StatRow min={150}>
        {BIN_STAT_ORDER.filter((kind) => list.visible.includes(kind)).map((kind) => (
          <Stat key={kind} label={BIN_STAT_LABEL[kind]} value={list.counts[kind]} sub="Deleted" />
        ))}
      </StatRow>
      <section className="card">
        <DataTable
          columns={COLUMNS}
          rows={rows}
          sort={{ current: sort, baseHref: "/setup/bin" }}
          rowKey={(row) => row.key}
          rowActions={(row) => <RestoreItemButton kind={row.kind} id={row.id} />}
          emptyText="The recycle bin is empty"
          emptyHint="Change the filters or the company selector to see more."
        />
      </section>
    </>
  );
}
