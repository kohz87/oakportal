import type { Metadata } from "next";
import Link from "next/link";
import { DataTable, PageHead, Pill, SearchBox, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDate } from "@/lib/time/format";
import { listPartials } from "@/server/templates/list-partials";
import { partialUsageCounts } from "@/server/templates/partial-usage";
import { PARTIAL_CATEGORY_LABELS } from "../_lib/template-options";
import { NewPartialButton } from "./_components/NewPartialButton";
import { partialRows, type PartialListRow } from "./_lib/partial-rows";

export const metadata: Metadata = { title: "Partials · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const COLUMNS: readonly DataColumn<PartialListRow>[] = [
  { key: "label", label: "Partial", render: (row) => <b>{row.label}</b> },
  { key: "name", label: "Reference", render: (row) => <code className="mono">{"{{> " + row.name + "}}"}</code> },
  { key: "category", label: "Category", render: (row) => <Pill tone="grey">{PARTIAL_CATEGORY_LABELS[row.category] ?? row.category}</Pill> },
  { key: "usedIn", label: "Used in", numeric: true, render: (row) => row.usedIn + (row.usedIn === 1 ? " template" : " templates") },
  { key: "updatedAt", label: "Updated", render: (row) => formatDate(row.updatedAt) },
];

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const ctx = await requireCtx();
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const [partials, usage] = await Promise.all([listPartials(ctx, { q: q || undefined }), partialUsageCounts(ctx)]);
  const rows = partialRows(partials, usage);
  return (
    <>
      <PageHead
        breadcrumb="Setup · Templates"
        title="Partials"
        subtitle="Reusable wording placed inside templates"
        actions={<NewPartialButton />}
      />
      <section className="card">
        <form method="get" action="/setup/partials" className="table-tools">
          <SearchBox name="q" placeholder="Search partials" defaultValue={q} />
        </form>
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.id}
          rowHref={(row) => "/setup/partials/" + row.id}
          emptyText="No partials yet"
          emptyHint="Partials are reusable wording, placed into templates with a reference."
        />
        <span className="foot-note">
          Templates pick up changes to a partial the next time they are generated. <Link href="/setup/templates">Back to templates</Link>
        </span>
      </section>
    </>
  );
}
