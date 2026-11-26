import type { Metadata } from "next";
import { DataTable, PageHead, Stat, StatRow, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { DELETED_KIND_LABEL } from "@/server/recycle-bin/deleted-kinds";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { RestoreItemButton } from "./_components/RestoreItemButton";
import { toBinRowView, type BinRowView } from "./_lib/to-bin-row-view";

export const metadata: Metadata = { title: "Recycle bin · Oakportal" };

const COLUMNS: readonly DataColumn<BinRowView>[] = [
  { key: "label", label: "Record", render: (row) => <b>{row.label}</b> },
  { key: "typeLabel", label: "Type" },
  { key: "deletedBy", label: "Deleted by" },
  { key: "deleted", label: "Deleted", width: "nowrap" },
];

// Deleted records, newest first. Restore puts a record back; records older than 30 days are removed by a background job.
export default async function Page() {
  const ctx = await requireCtx();
  const list = await listDeletedItems(ctx);
  const rows = list.items.map(toBinRowView);
  return (
    <>
      <PageHead
        breadcrumb="Setup · System"
        title="Recycle bin"
        subtitle="Deleted records wait here for 30 days, then are removed for good"
      />
      <StatRow min={170}>
        {list.visible.map((kind) => (
          <Stat key={kind} label={DELETED_KIND_LABEL[kind]} value={list.counts[kind]} sub="Deleted" />
        ))}
      </StatRow>
      <section className="card">
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.key}
          rowActions={(row) => <RestoreItemButton kind={row.kind} id={row.id} />}
          emptyText="The recycle bin is empty"
        />
      </section>
    </>
  );
}
