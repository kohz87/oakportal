import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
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
import { CompanyTable } from "./_components/CompanyTable";
import { RelationshipsCard } from "./_components/RelationshipsCard";
import { ScreeningKycCard } from "./_components/ScreeningKycCard";
import { buildCompaniesHref } from "./_lib/build-companies-href";
import { buildOwnerOptions } from "./_lib/build-owner-options";
import { companySavedViewsKey } from "./_lib/company-saved-views-key";
import { readCompanyListFilters } from "./_lib/read-company-list-filters";

export const metadata: Metadata = { title: "Companies · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const filters = readCompanyListFilters(await searchParams);
  const ctx = await requireCtx();
  // The top-bar choice is shown as a chip but does not filter this list: it is where a company is picked from.
  const scopeId = await readCompanyScope(ctx);
  const result = await listCompanies(ctx, {
    search: filters.q || undefined,
    stage: filters.stage,
    ownerUserId: filters.mine ? (ctx.userId ?? undefined) : undefined,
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
        subtitle={`${total} ${total === 1 ? "company" : "companies"}${contactCount === null ? "" : ` · ${contactCount} ${contactCount === 1 ? "contact" : "contacts"}`}`}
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
            views={
              <>
                <CompanyOwnerChip filters={filters} />
                <CompanySavedViews filters={filters} storageKey={companySavedViewsKey(ctx.workspaceId, ctx.userId ?? "anonymous")} />
              </>
            }
          />
          {result.total > result.rows.length ? (
            <p className="foot-note">
              Showing the first {result.rows.length} of {result.total} companies. Narrow the search to see the rest.
            </p>
          ) : null}
        </section>
        <aside className="side-col" aria-label="Relationships and screening">
          <RelationshipsCard ctx={ctx} />
          <ScreeningKycCard ctx={ctx} />
        </aside>
      </div>
    </>
  );
}
