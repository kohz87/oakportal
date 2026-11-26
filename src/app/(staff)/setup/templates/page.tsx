import type { Metadata } from "next";
import Link from "next/link";
import { DataTable, PageHead, Pill, SearchBox, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDate } from "@/lib/time/format";
import { listTemplates } from "@/server/templates/list-templates";
import { TEMPLATE_CATEGORY_LABELS, TEMPLATE_CATEGORY_OPTIONS } from "../_lib/template-options";
import { NewTemplateButton } from "./_components/NewTemplateButton";
import { templateRows, type TemplateListRow } from "./_lib/template-rows";

export const metadata: Metadata = { title: "Document templates · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const COLUMNS: readonly DataColumn<TemplateListRow>[] = [
  { key: "name", label: "Template", render: (row) => <b>{row.name}</b> },
  { key: "category", label: "Category", render: (row) => <Pill tone="blue">{TEMPLATE_CATEGORY_LABELS[row.category] ?? row.category}</Pill> },
  { key: "isActive", label: "Status", render: (row) => (row.isActive ? <Pill tone="green">Active</Pill> : <Pill tone="grey">Inactive</Pill>) },
  { key: "version", label: "Version", render: (row) => "v" + row.version },
  { key: "fieldCount", label: "Fields", numeric: true },
  { key: "updatedAt", label: "Updated", render: (row) => formatDate(row.updatedAt) },
];

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const ctx = await requireCtx();
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const requested = typeof params.cat === "string" ? params.cat : "";
  const category = TEMPLATE_CATEGORY_OPTIONS.some((option) => option.value === requested) ? requested : "";
  const rows = templateRows(await listTemplates(ctx, { q: q || undefined, category: category || undefined }));
  const chipHref = (value: string) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (value) search.set("cat", value);
    const query = search.toString();
    return query ? "/setup/templates?" + query : "/setup/templates";
  };
  return (
    <>
      <PageHead
        breadcrumb="Setup · Templates"
        title="Document templates"
        subtitle="Word templates used by document generation"
        actions={<NewTemplateButton />}
      />
      <div className="chips" aria-label="Categories">
        <Link className={"chip" + (category === "" ? " on" : "")} href={chipHref("")}>All</Link>
        {TEMPLATE_CATEGORY_OPTIONS.map((option) => (
          <Link key={option.value} className={"chip" + (category === option.value ? " on" : "")} href={chipHref(option.value)}>
            {option.label}
          </Link>
        ))}
      </div>
      <section className="card">
        <form method="get" action="/setup/templates" className="table-tools">
          <SearchBox name="q" placeholder="Search templates" defaultValue={q} />
          {category ? <input type="hidden" name="cat" value={category} /> : null}
        </form>
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.id}
          rowHref={(row) => "/setup/templates/" + row.id}
          emptyText="No templates yet"
          emptyHint="Create a Word template to generate documents from it."
        />
        <span className="foot-note">Open a template to edit it and preview the PDF.</span>
      </section>
    </>
  );
}
