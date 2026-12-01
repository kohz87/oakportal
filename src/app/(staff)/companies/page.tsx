import type { Metadata } from "next";
import { ButtonLink, PageHead, Pager, withSort } from "@/components/ui";
import { readPage } from "@/lib/url/read-page";
import { readSort } from "@/lib/sort/read-sort";
import { COMPANY_SORT_KEYS } from "@/server/companies/company-sort-keys";
import { requireCtx } from "@/lib/auth/require-ctx";
import { CompanyScopeChip } from "../_shared/CompanyScopeChip";
import { loadShellCompanies } from "../_shared/load-shell-companies";
import { readCompanyScope } from "../_shared/read-company-scope";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { listCompanies } from "@/server/companies/list-companies";
import { countContacts } from "@/server/contacts/count-contacts";
import { loadIfPermitted } from "./_lib/load-if-permitted";
import { CompanyOwnerChip } from "./_components/CompanyOwnerChip";
import { CompanySavedViews } from "./_components/CompanySavedViews";
import { CompanySearch } from "./_components/CompanySearch";
import { CompanyStageChips } from "./_components/CompanyStageChips";
import { companySubtitleCount } from "./_lib/company-subtitle-count";
import { CompanyTable } from "./_components/CompanyTable";
import { RelationshipsCard } from "./_components/RelationshipsCard";
import { ScreeningKycCard } from "./_components/ScreeningKycCard";
import { buildCompaniesHref } from "./_lib/build-companies-href";
import { buildOwnerOptions } from "./_lib/build-owner-options";
import { companySavedViewsKey } from "./_lib/company-saved-views-key";
import { readCompanyListFilters } from "./_lib/read-company-list-filters";

const COMPANIES_PAGE_SIZE = 50;

export const metadata: Metadata = { title: "Companies · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const rawParams = await searchParams;
  const filters = readCompanyListFilters(rawParams);
  const page = readPage(rawParams.page);
  const sort = readSort(rawParams, COMPANY_SORT_KEYS);
  const ctx = await requireCtx();
  // The top-bar choice limits the list (and its counts) to that company; the chip clears it.
  const scopeId = await readCompanyScope(ctx);
  const result = await listCompanies(ctx, {
    search: filters.q || undefined,
    companyId: scopeId,
    stage: filters.stage,
    ownerUserId: filters.mine ? (ctx.userId ?? undefined) : undefined,
    limit: COMPANIES_PAGE_SIZE,
    page,
    sort,
  });
  const scopeName = scopeId ? (await loadShellCompanies(ctx, scopeId)).companies.find((c) => c.id === scopeId)?.name : undefined;
  const [canUpdate, canDelete] = await Promise.all([hasPermission(ctx, "companies", "update"), hasPermission(ctx, "companies", "delete")]);
  const ownerOptions = canUpdate ? buildOwnerOptions(await listWorkspaceMembers(ctx), ctx.userId) : [];
  const contactCount = await loadIfPermitted(() => countContacts(ctx));
  const total = Object.values(result.stageCounts).reduce((sum, count) => sum + count, 0);
  return (
    <>
      <PageHead
        title="Companies"
        subtitle={`${companySubtitleCount(total, filters.q)}${contactCount === null ? "" : ` · ${contactCount} ${contactCount === 1 ? "contact" : "contacts"}`}`}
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
      <div className="row">
        <section className="card grow" aria-label="Companies">
          {scopeId ? <CompanyScopeChip label={scopeName ?? "One company"} next={buildCompaniesHref(filters)} /> : null}
          <CompanyStageChips filters={filters} counts={result.stageCounts} total={total} />
          <CompanyTable
            rows={result.rows}
            ownerOptions={ownerOptions}
            canUpdate={canUpdate}
            canDelete={canDelete}
            search={<CompanySearch filters={filters} />}
            viewsActive={filters.mine ? 1 : 0}
            searchText={filters.q}
            sort={{ current: sort, baseHref: buildCompaniesHref(filters), presorted: true }}
            views={
              <>
                <CompanyOwnerChip filters={filters} />
                <CompanySavedViews filters={filters} storageKey={companySavedViewsKey(ctx.workspaceId, ctx.userId ?? "anonymous")} />
              </>
            }
          />
          <Pager page={page} pageSize={COMPANIES_PAGE_SIZE} total={result.total} baseHref={withSort(buildCompaniesHref(filters), sort)} noun={["company", "companies"]} />
        </section>
        <aside className="side-col" aria-label="Relationships and screening">
          <RelationshipsCard ctx={ctx} />
          <ScreeningKycCard ctx={ctx} />
        </aside>
      </div>
    </>
  );
}
