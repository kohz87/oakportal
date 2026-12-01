import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, EmptyState, PageHead } from "@/components/ui";
import { listCompanyHistory } from "@/server/audit-history/list-company-history";
import { AuditRowsTable } from "../_components/AuditRowsTable";
import { parseAuditKindFilter } from "../_components/audit-kind-filter";
import { loadCompany } from "../_components/load-company";
import { NO_HISTORY_TEXT } from "@/lib/labels/no-history-text";
import { readSort } from "@/lib/sort/read-sort";
import { firstParam } from "@/lib/url/first-param";
import { KindFilterChips } from "../_components/KindFilterChips";

const PAGE_SIZE = 50;
// The columns that sort the history (all pages, in the database): When, Action, What happened, Who, Through.
const COMPANY_AUDIT_SORT_KEYS = ["when", "actionLabel", "what", "who", "channel"];

export const metadata: Metadata = { title: "Company audit history · Oakportal" };

// Full audit history for one company (its vault and e-signing events included), 50 rows a page (?page=), filtered by ?kind=change|docs|sign|agent.
export default async function Page(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ kind?: string | string[]; page?: string | string[]; sort?: string | string[]; dir?: string | string[] }>;
}) {
  const { id } = await props.params;
  const search = await props.searchParams;
  const kind = parseAuditKindFilter(firstParam(search.kind));
  const page = Math.max(1, Math.min(1000, Number.parseInt(firstParam(search.page) ?? "1", 10) || 1));
  const sort = readSort(search, COMPANY_AUDIT_SORT_KEYS);
  const loaded = await loadCompany(id);
  if (!loaded.ok) {
    return (
      <section className="card">
        <EmptyState title="You cannot open this history" description={loaded.message} />
      </section>
    );
  }
  const name = loaded.view.company.name;
  const { rows, hasMore } = await listCompanyHistory(loaded.ctx, {
    companyId: id,
    kind: kind === "all" ? undefined : kind,
    page,
    limit: PAGE_SIZE,
    sort,
  });
  const pageHref = (to: number) => {
    const query = new URLSearchParams();
    if (kind !== "all") query.set("kind", kind);
    if (sort) {
      query.set("sort", sort.key);
      if (sort.dir === "desc") query.set("dir", "desc");
    }
    if (to > 1) query.set("page", String(to));
    const text = query.toString();
    return "/companies/" + id + "/audit" + (text ? "?" + text : "");
  };
  return (
    <>
      <PageHead
        breadcrumb={
          <>
            <Link href="/companies">Companies</Link>
            {" / "}
            <Link href={"/companies/" + id}>{name}</Link>
            {" / Audit history"}
          </>
        }
        clientName={name}
        actions={
          <ButtonLink href={"/companies/" + id + "/audit/export" + (kind === "all" ? "" : "?kind=" + kind)} icon="docs" prefetch={false}>
            Export CSV
          </ButtonLink>
        }
        title="Audit history"
        subtitle={name + " · every change, document and signing event, with who made it and how"}
      />
      <section className="card">
        <AuditRowsTable sort={{ current: sort, baseHref: "/companies/" + id + "/audit" + (kind === "all" ? "" : "?kind=" + kind), presorted: true }} rows={rows} emptyText={kind === "all" ? "No history recorded" : "Nothing in this filter"} emptyHint={kind === "all" ? NO_HISTORY_TEXT : "Pick another kind of change to see more."} filters={<KindFilterChips kind={kind} />} />
        {page > 1 || hasMore ? (
          <div className="acts end">
            {page > 1 ? <ButtonLink href={pageHref(page - 1)} size="sm">Newer</ButtonLink> : null}
            {hasMore ? <ButtonLink href={pageHref(page + 1)} size="sm">Older</ButtonLink> : null}
          </div>
        ) : null}
      </section>
    </>
  );
}
