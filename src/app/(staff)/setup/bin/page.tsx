import type { Metadata } from "next";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { readSort } from "@/lib/sort/read-sort";
import { sortRows } from "@/lib/sort/sort-rows";
import { withSortParams } from "@/lib/sort/with-sort-params";
import { readPage } from "@/lib/url/read-page";
import { DataTable, PageHead, Pager, Stat, StatRow, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { BIN_LIST_LIMIT } from "@/server/recycle-bin/deleted-kinds";
import { listBinGroups } from "@/server/recycle-bin/list-bin-groups";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { BinGroupsCard } from "./_components/BinGroupsCard";
import { PurgeAllButton } from "./_components/PurgeAllButton";
import { RestoreItemButton } from "./_components/RestoreItemButton";
import { BIN_STAT_LABEL, BIN_STAT_ORDER } from "./_lib/bin-stat-order";
import { toBinRowView, type BinRowView } from "./_lib/to-bin-row-view";

export const metadata: Metadata = { title: "Recycle bin · Oakportal" };

const COLUMNS: readonly DataColumn<BinRowView>[] = [
  { key: "label", label: "Record", render: (row) => <b>{row.label}</b>, sub: (row) => row.detail },
  { key: "typeLabel", label: "Type" },
  { key: "deletedBy", label: "Deleted by" },
  { key: "deleted", label: "Deleted", width: "nowrap" },
];

const SORT_KEYS = ["label", "typeLabel", "deletedBy", "deleted"];
const PAGE_SIZE = 50;

// Deleted records, newest first. Restore puts a record back; Purge all deletes what can be deleted for good, and a background job removes records older than 30 days, except a Word template that was replaced by its Oakportal version.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const sort = readSort(params, SORT_KEYS);
  const ctx = await requireCtx();
  const [list, groups] = await Promise.all([listDeletedItems(ctx), listBinGroups(ctx)]);
  const rows = list.items.map(toBinRowView);
  // The whole list is put in order first (by the deletion time, not the words shown), then cut into pages.
  const sorted = sortRows(rows, sort, (row, key) => (key === "deleted" ? row.deletedAtMs : (row as unknown as Record<string, unknown>)[key]));
  const page = readPage(params.page);
  return (
    <>
      <PageHead
        title="Recycle bin"
        subtitle="Deleted records wait here; restore them or delete them for good"
        actions={<PurgeAllButton empty={rows.length === 0} replacedWord={list.items.some((item) => item.replacedWord)} />}
      />
      <StatRow min={150}>
        {BIN_STAT_ORDER.filter((kind) => list.visible.includes(kind)).map((kind) => (
          <Stat key={kind} label={BIN_STAT_LABEL[kind]} value={list.counts[kind]} sub="Deleted" />
        ))}
      </StatRow>
      <BinGroupsCard groups={groups} />
      <section className="card">
        <DataTable
          columns={COLUMNS}
          rows={paginateRows(sorted, page, PAGE_SIZE)}
          sort={{ current: sort, baseHref: "/setup/bin", presorted: true }}
          rowKey={(row) => row.key}
          rowActions={(row) => <RestoreItemButton kind={row.kind} id={row.id} label={row.label} />}
          emptyText="The recycle bin is empty"
        />
        <Pager page={page} pageSize={PAGE_SIZE} total={rows.length} more={list.cutKinds.length > 0} baseHref={withSortParams("/setup/bin", sort)} noun={["record", "records"]} label="Recycle bin pages" />
        {list.cutKinds.length > 0 ? (
          <p className="foot-note">The list shows the newest {BIN_LIST_LIMIT.toLocaleString("en-SG")} deleted records of each kind. Older ones are still in the bin; the counts above include them.</p>
        ) : null}
      </section>
    </>
  );
}
