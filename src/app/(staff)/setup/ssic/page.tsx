import { readClampedPage } from "@/lib/sort/read-clamped-page";
import type { Metadata } from "next";
import { EmptyClear, InlineSearch, PageHead, Pager, describeEmpty } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { firstParam } from "@/lib/url/first-param";
import { listSsicCodes } from "@/server/ssic/list-ssic-codes";
import { SsicFormDialog } from "./_components/SsicFormDialog";
import { SsicImportDialog } from "./_components/SsicImportDialog";
import { SsicTable } from "./_components/SsicTable";

export const metadata: Metadata = { title: "SSIC codes · Oakportal" };

const PAGE_SIZE = 50;

// The SSIC codes staff pick on a company. Active codes are listed by default; Archived shows the codes hidden from the picker.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const q = firstParam(params.q)?.trim() ?? "";
  const archivedView = firstParam(params.show) === "archived";
  const page = Math.max(1, Number.parseInt(firstParam(params.page) ?? "1", 10) || 1);
  const ctx = await requireCtx();
  const [canCreate, canUpdate, canDelete] = await Promise.all([
    hasPermission(ctx, "catalog", "create"),
    hasPermission(ctx, "catalog", "update"),
    hasPermission(ctx, "catalog", "delete"),
  ]);
  const list = await readClampedPage(page, PAGE_SIZE, (shown) => listSsicCodes(ctx, { search: q, show: archivedView ? "archived" : "active", page: shown, pageSize: PAGE_SIZE }));
  const empty = describeEmpty({
    noun: archivedView ? "archived SSIC codes" : "SSIC codes",
    search: q,
    firstRun: { title: "No SSIC codes yet", hint: "Add a code, or import the official list from a CSV file." },
  });
  const listHref = (show: "active" | "archived"): string => (show === "archived" ? "/setup/ssic?show=archived" : "/setup/ssic");
  const pagerHref = "/setup/ssic?" + new URLSearchParams({ ...(q ? { q } : {}), ...(archivedView ? { show: "archived" } : {}) }).toString();
  return (
    <>
      <PageHead
        title="SSIC codes"
        subtitle="The activity codes staff pick on a company"
        actions={
          <>
            {canCreate && canUpdate ? <SsicImportDialog /> : null}
            {canCreate ? <SsicFormDialog triggerLabel="Add code" triggerIcon="plus" primary /> : null}
          </>
        }
      />
      <div className="tools">
        <InlineSearch placeholder="Search code or description" />
        <nav className="seg" aria-label="Code list">
          <a href={listHref("active")} className={archivedView ? undefined : "on"} aria-current={archivedView ? undefined : "page"}>
            Active ({list.activeCount})
          </a>
          <a href={listHref("archived")} className={archivedView ? "on" : undefined} aria-current={archivedView ? "page" : undefined}>
            Archived ({list.archivedCount})
          </a>
        </nav>
      </div>
      <section className="card">
        <SsicTable
          rows={list.rows}
          archivedView={archivedView}
          canEdit={canUpdate}
          canArchive={archivedView ? canUpdate : canDelete}
          emptyText={empty.title}
          emptyHint={empty.hint}
          emptyAction={<EmptyClear empty={empty} href="/setup/ssic" />}
        />
      </section>
      <Pager page={list.page} pageSize={PAGE_SIZE} total={list.total} baseHref={pagerHref} noun={["SSIC code", "SSIC codes"]} />
    </>
  );
}
