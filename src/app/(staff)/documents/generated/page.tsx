import type { Metadata } from "next";
import { Suspense } from "react";
import { ActiveFilterChips, Button, ButtonLink, InlineSearch, PageHead, Pager, withSort } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { clampPage } from "@/lib/sort/clamp-page";
import { readSort } from "@/lib/sort/read-sort";
import { readPage } from "@/lib/url/read-page";
import { GENERATED_SORT_KEYS } from "@/server/generation/generated-sort-keys";
import { countListedGeneratedDocuments } from "@/server/generation/count-listed-generated-documents";
import { countGeneratedDocuments } from "@/server/generation/count-generated-documents";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { CompanyScopeChip } from "../../_shared/CompanyScopeChip";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { optionLabel } from "../../_shared/option-label";
import { readCompanyScope } from "../../_shared/read-company-scope";
import { GeneratedStatusChips } from "./_components/GeneratedStatusChips";
import { GeneratedTable } from "./_components/GeneratedTable";
import { generatedListHref } from "./_lib/generated-list-href";
import { readGeneratedFilters } from "./_lib/read-generated-filters";

const PAGE_SIZE = 50;

export const metadata: Metadata = { title: "Document generation · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Generated documents with a status control and search; archived ones show only under Archived. Ticked rows get bulk actions (finalize,
// archive, delete, download, send for signing).
export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const filters = readGeneratedFilters(params);
  const sort = readSort(params, GENERATED_SORT_KEYS);
  const ctx = await requireCtx();
  // A batch link names its own documents, so it wins over the company picked in the top bar.
  const companyId = filters.batchId ? undefined : await readCompanyScope(ctx);
  // Count first, so a page past the end (or one whose last document was just deleted) reads the last page, never an empty table.
  const [total, counts, companyChoices] = await Promise.all([
    countListedGeneratedDocuments(ctx, { ...filters, companyId }),
    countGeneratedDocuments(ctx, filters.batchId, companyId),
    companyId ? loadCompanyChoices(ctx, [companyId]) : null,
  ]);
  const page = clampPage(readPage(params.page), total, PAGE_SIZE);
  const rows = await listGeneratedDocuments(ctx, { ...filters, companyId, page, limit: PAGE_SIZE, sort });
  const companyLabel = companyId ? optionLabel(companyChoices, companyId) : null;
  const [canUpdate, canDelete, canCreateEnvelope, canUpdateEnvelope] = await Promise.all([
    hasPermission(ctx, "generation", "update"),
    hasPermission(ctx, "generation", "delete"),
    hasPermission(ctx, "esigning", "create"),
    hasPermission(ctx, "esigning", "update"),
  ]);
  return (
    <>
      <PageHead
        title="Document generation"
        subtitle="Documents made from your templates; finalize, then send for signing"
        actions={
          <ButtonLink href="/documents/generate" variant="primary" icon="plus">
            Generate documents
          </ButtonLink>
        }
      />
      {companyId && companyLabel ? <CompanyScopeChip label={companyLabel} next={generatedListHref(filters)} /> : null}
      <div className="tools">
        <GeneratedStatusChips filters={filters} counts={counts} />
        {filters.batchId ? (
          <ActiveFilterChips items={[{ key: "batch", label: "Only this batch's documents", href: generatedListHref({ ...filters, batchId: undefined }) }]} />
        ) : null}
      </div>
      <section className="card" aria-label="Generated documents">
        <GeneratedTable rows={rows} sort={{ current: sort, baseHref: generatedListHref(filters), presorted: true }} statusFilter={filters.status} searchText={filters.q}
          companyLabel={companyLabel}
          canUpdate={canUpdate}
          canDelete={canDelete}
          canSend={canCreateEnvelope && canUpdateEnvelope}
          clearHref={companyId ? clearCompanyScopeHref("/documents/generated") : "/documents/generated"}
          toolbar={
            <>
              <Suspense fallback={null}>
                <InlineSearch maxLength={120} placeholder="Search by title, company or template" />
              </Suspense>
              <noscript>
                <form method="get" action="/documents/generated" role="search" className="tools-search">
                  {filters.batchId ? <input type="hidden" name="batch" value={filters.batchId} /> : null}
                  {filters.status !== "all" ? <input type="hidden" name="status" value={filters.status} /> : null}
                  <input type="search" name="q" className="input" defaultValue={filters.q} maxLength={120} aria-label="Search by title, company or template" />
                  <Button type="submit">Search</Button>
                </form>
              </noscript>
            </>
          }
        />
        <Pager page={page} pageSize={PAGE_SIZE} total={total} baseHref={withSort(generatedListHref(filters), sort)} noun={["document", "documents"]} label="Document pages" />
      </section>
    </>
  );
}
