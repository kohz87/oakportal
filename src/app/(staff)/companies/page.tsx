import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { readCompanyScope } from "../_shared/read-company-scope";
import { listCompanies } from "@/server/companies/list-companies";
import { CompanyOwnerChip } from "./_components/CompanyOwnerChip";
import { CompanySearch } from "./_components/CompanySearch";
import { CompanyStageChips } from "./_components/CompanyStageChips";
import { CompanyTable } from "./_components/CompanyTable";
import { RelationshipsCard } from "./_components/RelationshipsCard";
import { readCompanyListFilters } from "./_lib/read-company-list-filters";

export const metadata: Metadata = { title: "Companies · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const filters = readCompanyListFilters(await searchParams);
  const ctx = await requireCtx();
  const result = await listCompanies(ctx, {
    search: filters.q || undefined,
    stage: filters.stage,
    ownerUserId: filters.mine ? (ctx.userId ?? undefined) : undefined,
    companyId: await readCompanyScope(ctx),
  });
  const total = Object.values(result.stageCounts).reduce((sum, count) => sum + count, 0);
  return (
    <>
      <PageHead
        breadcrumb="Clients"
        title="Companies"
        subtitle={`${total} ${total === 1 ? "company" : "companies"}`}
        actions={
          <>
            <ButtonLink href="/companies/bizfile" icon="upload">
              Upload BizFile
            </ButtonLink>
            <ButtonLink href="/companies/new" variant="primary" icon="plus">
              Add company
            </ButtonLink>
          </>
        }
      />
      <div className="co-split">
        <section className="card co-main" aria-label="Companies">
          <div className="acts">
            <CompanySearch filters={filters} />
            <CompanyOwnerChip filters={filters} />
          </div>
          <CompanyStageChips filters={filters} counts={result.stageCounts} total={total} />
          <CompanyTable rows={result.rows} />
          {result.total > result.rows.length ? (
            <p className="foot-note">
              Showing the first {result.rows.length} of {result.total} companies. Narrow the search to see the rest.
            </p>
          ) : null}
        </section>
        <aside className="co-side" aria-label="Relationships">
          <RelationshipsCard ctx={ctx} />
        </aside>
      </div>
    </>
  );
}
