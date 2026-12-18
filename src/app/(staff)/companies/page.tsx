import type { Metadata } from "next";
import { ButtonLink, InlineSearch, PageHead, Pager, withSort } from "@/components/ui";
import { Suspense } from "react";
import { readPage } from "@/lib/url/read-page";
import { readSort } from "@/lib/sort/read-sort";
import { COMPANY_SORT_KEYS } from "@/server/companies/company-sort-keys";
import { requireCtx } from "@/lib/auth/require-ctx";
import { clearCompanyScopeHref } from "../_shared/clear-company-scope-href";
import { CompanyScopeChip } from "../_shared/CompanyScopeChip";
import { loadShellCompanies } from "../_shared/load-shell-companies";
import { readCompanyScope } from "../_shared/read-company-scope";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { listCompanies } from "@/server/companies/list-companies";
import { countContacts } from "@/server/contacts/count-contacts";
import { loadIfPermitted } from "./_lib/load-if-permitted";
import { CompaniesBizfileLink } from "./_components/CompaniesBizfileLink";
import { CompanyOwnerChip } from "./_components/CompanyOwnerChip";
import { CompanySavedViews } from "./_components/CompanySavedViews";
import { CompanyStageChips } from "./_components/CompanyStageChips";
import { companySubtitleCount } from "./_lib/company-subtitle-count";
import { CompanyTable } from "./_components/CompanyTable";
import { RelationshipsCard } from "./_components/RelationshipsCard";
import { ScreeningKycCard } from "./_components/ScreeningKycCard";
import { buildCompaniesHref } from "./_lib/build-companies-href";
import { buildOwnerOptions } from "./_lib/build-owner-options";
import { companyFilterLabels } from "./_lib/company-filter-labels";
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
  const [canUpdate, canDelete, canCreate] = await Promise.all([hasPermission(ctx, "companies", "update"), hasPermission(ctx, "companies", "delete"), hasPermission(ctx, "companies", "create")]);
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
            <CompaniesBizfileLink canCreate={canCreate} />
            <ButtonLink href="/companies/new" variant="primary" icon="plus">
              Add company
            </ButtonLink>
          </>
        }
      />
      <div className="row">
        <section className="card grow grow-table" aria-label="Companies">
          {scopeId ? <CompanyScopeChip label={scopeName ?? "One company"} next={buildCompaniesHref(filters)} /> : null}
          <CompanyStageChips filters={filters} counts={result.stageCounts} total={total} />
          <CompanyTable
            rows={result.rows}
            ownerOptions={ownerOptions}
            canUpdate={canUpdate}
            canDelete={canDelete}
            search={
              <Suspense fallback={null}>
                <InlineSearch maxLength={100} placeholder="Search name, UEN, officer, address" />
              </Suspense>
            }
            filters={<CompanyOwnerChip filters={filters} />}
            searchText={filters.q}
            sort={{ current: sort, baseHref: buildCompaniesHref(filters), presorted: true }}
            filterLabels={[...(scopeId ? [scopeName ?? "One company"] : []), ...companyFilterLabels(filters)]}
            clearHref={scopeId ? clearCompanyScopeHref("/companies") : "/companies"}
            views={
              <>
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
