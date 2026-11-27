import type { Metadata } from "next";
import Link from "next/link";
import { DeferredControl, EmptyState, PageHead } from "@/components/ui";
import { listAuditForCompany } from "@/server/audit-history/list-audit-for-company";
import { AuditRowsTable } from "../_components/AuditRowsTable";
import { parseAuditKindFilter } from "../_components/audit-kind-filter";
import { loadCompany } from "../_components/load-company";
import { firstParam } from "@/lib/url/first-param";
import { KindFilterChips } from "../_components/KindFilterChips";

export const metadata: Metadata = { title: "Company audit history · Oakportal" };

// Full audit history for one company, filtered by ?kind=change|docs|sign|agent.
export default async function Page(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ kind?: string | string[] }>;
}) {
  const { id } = await props.params;
  const search = await props.searchParams;
  const kind = parseAuditKindFilter(firstParam(search.kind));
  const loaded = await loadCompany(id);
  if (!loaded.ok) {
    return (
      <section className="card">
        <EmptyState title="You cannot open this history" description={loaded.message} />
      </section>
    );
  }
  const name = loaded.view.company.name;
  const rows = await listAuditForCompany(loaded.ctx, {
    companyId: id,
    kind: kind === "all" ? undefined : kind,
    limit: 200,
  });
  return (
    <>
      <PageHead
        breadcrumb={
          <>
            <Link href="/companies">Companies</Link>
            {" / "}
            <Link href={"/companies/" + id}>{loaded.view.company.displayAlias ?? name}</Link>
            {" / Audit history"}
          </>
        }
        actions={<DeferredControl label="Export CSV" icon="docs" />}
        title="Audit history"
        subtitle={name + " · every change, with who made it and how"}
      />
      <section className="card">
        <AuditRowsTable rows={rows} emptyText="Nothing in this filter" filters={<KindFilterChips kind={kind} />} />
      </section>
    </>
  );
}
