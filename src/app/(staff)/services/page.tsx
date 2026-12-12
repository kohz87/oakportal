import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, InlineSearch, PageHead, Pager } from "@/components/ui";
import { firstParam } from "@/lib/url/first-param";
import { readPage } from "@/lib/url/read-page";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { AppError, PermissionError } from "@/lib/errors";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { CompanyScopeChip } from "../_shared/CompanyScopeChip";
import { clearCompanyScopeHref } from "../_shared/clear-company-scope-href";
import { loadCompanyChoices } from "../_shared/load-company-choices";
import { optionLabel } from "../_shared/option-label";
import { readCompanyScope } from "../_shared/read-company-scope";
import { loadServiceVariantOptions } from "../_shared/load-service-variant-options";
import { getServiceOwner } from "@/server/client-services/get-service-owner";
import { getServicesRoster } from "@/server/client-services/get-services-roster";
import { serviceOwnerOptions } from "./_lib/service-owner-options";
import { servicesHref } from "./_lib/services-href";
import { parseServicesSearch } from "./_lib/services-search";
import { AssignClientOwnerDialog } from "./_components/AssignClientOwnerDialog";
import { AssignServiceDialog } from "./_components/AssignServiceDialog";
import { ServiceDrawerBody } from "./_components/ServiceDrawerBody";
import { ServiceDrawerFrame } from "./_components/ServiceDrawerFrame";
import { ServicesFamilyChips } from "./_components/ServicesFamilyChips";
import { ServicesTable } from "./_components/ServicesTable";
import { pageSortedServiceIds } from "./_lib/page-sorted-service-ids";
import { serviceFilterLabels } from "./_lib/service-filter-labels";
import { toServiceTableRow } from "./_lib/to-service-table-row";
import { ServicesSwitches } from "./_components/ServicesSwitches";

const ROSTER_PAGE_SIZE = 200;

export const metadata: Metadata = { title: "Services · Oakportal" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const rawSearch = await searchParams;
  const search = parseServicesSearch(rawSearch);
  const page = readPage(rawSearch.page);
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  const header = (
    <PageHead
      title="Services"
      subtitle="What each client has engaged the firm for; services create deadlines and billing"
    />
  );
  const companyId = await readCompanyScope(ctx);
  // A column sort orders every matching service (not one page of companies), then pages the sorted services; only that page's rows are loaded in full.
  let sortedPage: { ids: string[]; total: number } | null = null;
  let roster: Awaited<ReturnType<typeof getServicesRoster>>;
  try {
    sortedPage = search.sort ? await pageSortedServiceIds(ctx, search, search.sort, page, ROSTER_PAGE_SIZE, companyId) : null;
    roster = await getServicesRoster(ctx, { limit: ROSTER_PAGE_SIZE, page: sortedPage ? 1 : page, status: search.status ?? "active", q: search.q, family: search.family, serviceIds: sortedPage?.ids, companyId });
  } catch (err) {
    if (err instanceof AppError) {
      return (
        <>
          {header}
          <EmptyState title="Services cannot load" description={err.message} />
        </>
      );
    }
    throw err;
  }
  const [companyOptions, variantOptions] = await Promise.all([loadCompanyChoices(ctx, [companyId]), loadServiceVariantOptions(ctx)]);
  // Clearing a search or filter in the Archived view stays in it.
  const listBase = search.status === "archived" ? "/services?status=archived" : "/services";
  const companyLabel = companyId ? optionLabel(companyOptions, companyId) : null;
  // Without a sort the rows are in company order; with one they follow the sorted page's ids.
  const byId = new Map(roster.serviceRows.map((row) => [row.id, row]));
  const ordered = sortedPage ? sortedPage.ids.flatMap((id) => byId.get(id) ?? []) : roster.serviceRows.filter((row) => !search.family || row.familyName === search.family);
  const rows = ordered.map((row) => toServiceTableRow(row, search));
  // The drawer finds its service by id, whatever the status switch or search shows; read-only only when it was removed.
  const canAssignOwner = (await hasPermission(ctx, "services", "update")) && (await hasPermission(ctx, "companies", "update"));
  const owner = search.service ? await getServiceOwner(ctx, search.service) : null;
  // ?assign=owner opens only the client-owner dialog (instead of the drawer), for a person who may set it.
  const assigning = firstParam(rawSearch.assign) === "owner" && canAssignOwner && owner && !owner.archived ? owner : null;
  const ownerOptions = assigning ? serviceOwnerOptions(await listWorkspaceMembers(ctx), ctx.userId) : [];
  return (
    <>
      <PageHead
        title="Services"
        subtitle="What each client has engaged the firm for; services create deadlines and billing"
        actions={<AssignServiceDialog companies={companyOptions} variants={variantOptions} />}
      />
      {companyId && companyLabel ? <CompanyScopeChip label={companyLabel} next={servicesHref(search, { service: undefined, page: undefined })} /> : null}
      <div className="tools">
        <div className="tools-l">
          <ServicesSwitches search={search} counts={roster.statusCounts} />
        </div>
        <ServicesFamilyChips search={search} families={roster.families.map((family) => family.name)} />
      </div>
      <section className="card svc-table" aria-label="Services">
        <ServicesTable
          rows={rows}
          showBilling={roster.showBilling}
          searchText={search.q ?? ""}
          filterLabels={[...(companyLabel ? [companyLabel] : []), ...serviceFilterLabels(search)]}
          clearHref={companyId ? clearCompanyScopeHref(listBase) : listBase}
          canAssignOwner={canAssignOwner}
          sort={{ current: search.sort, baseHref: servicesHref(search, { service: undefined, page: undefined }), presorted: true }}
          archived={search.status === "archived"}
          archivedHref={servicesHref(search, { status: search.status === "archived" ? "active" : "archived", service: undefined })}
          search={
            <Suspense fallback={null}>
              <InlineSearch maxLength={100} placeholder="Search companies or services" />
            </Suspense>
          }
        />
      </section>
      <Pager
        page={page}
        pageSize={ROSTER_PAGE_SIZE}
        total={sortedPage ? sortedPage.total : roster.totalCompanies}
        baseHref={servicesHref(search, { service: undefined, page: undefined })}
        noun={sortedPage ? ["service", "services"] : ["company", "companies"]}
        label={sortedPage ? "Service pages" : "Company pages"}
      />
      {search.service && assigning ? (
        <AssignClientOwnerDialog
          key={search.service}
          clientServiceId={search.service}
          companyName={assigning.companyName}
          ownerUserId={assigning.ownerUserId}
          ownerOptions={ownerOptions}
          closeHref={servicesHref(search, { service: undefined })}
        />
      ) : search.service ? (
        <ServiceDrawerFrame closeHref={servicesHref(search, { service: undefined })}>
          {owner ? (
            <ServiceDrawerBody serviceId={search.service} companyId={owner.companyId} companyName={owner.companyName} archived={owner.archived} ownerUserId={owner.ownerUserId} />
          ) : (
            <EmptyState title="Service not found" description="It may have been removed." />
          )}
        </ServiceDrawerFrame>
      ) : null}
    </>
  );
}
