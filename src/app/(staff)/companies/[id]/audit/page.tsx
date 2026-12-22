import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, EmptyState, PageHead, Pager, withSort } from "@/components/ui";
import { listCompanyHistory } from "@/server/audit-history/list-company-history";
import { AuditRowsTable } from "../_components/AuditRowsTable";
import { parseAuditKindFilter } from "../_components/audit-kind-filter";
import { loadCompany } from "../_components/load-company";
import { NO_HISTORY_TEXT } from "@/lib/labels/no-history-text";
import { clampPage } from "@/lib/sort/clamp-page";
import { readSort } from "@/lib/sort/read-sort";
import { firstParam } from "@/lib/url/first-param";

const PAGE_SIZE = 50;
// The history reads no page past this one (listCompanyHistorySchema), so the pager stops there too.
const LAST_PAGE = 1000;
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
  const asked = Math.max(1, Math.min(LAST_PAGE, Number.parseInt(firstParam(search.page) ?? "1", 10) || 1));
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
  const read = (at: number) => listCompanyHistory(loaded.ctx, { companyId: id, kind: kind === "all" ? undefined : kind, page: at, limit: PAGE_SIZE, sort, withTotal: true });
  let history = await read(asked);
  // A page past the end (an old link) shows the last page, not an empty list with no way back.
  const page = clampPage(asked, Math.min(history.total ?? 0, LAST_PAGE * PAGE_SIZE), PAGE_SIZE);
  if (page !== asked) history = await read(page);
  const { rows } = history;
  const total = history.total ?? 0;
  // The history's own address with the kind kept; the sort headers and the pager add to it.
  const listHref = "/companies/" + id + "/audit" + (kind === "all" ? "" : "?kind=" + kind);
  return (
    <>
      <PageHead
        back={"/companies/" + id}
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
        <AuditRowsTable sort={{ current: sort, baseHref: listHref, presorted: true }} rows={rows} emptyText={kind === "all" ? "No history recorded" : "Nothing in this filter"} emptyHint={kind === "all" ? NO_HISTORY_TEXT : "Pick another kind of change to see more."} kind={kind} />
        <Pager page={page} pageSize={PAGE_SIZE} total={Math.min(total, LAST_PAGE * PAGE_SIZE)} more={total > LAST_PAGE * PAGE_SIZE} baseHref={withSort(listHref, sort)} noun={["history entry", "history entries"]} label="History pages" />
      </section>
    </>
  );
}
