import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, InlineSearch, PageHead, Pager, type SelectOption } from "@/components/ui";
import { readPage } from "@/lib/url/read-page";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError, PermissionError } from "@/lib/errors";
import { listCatalog } from "@/server/catalog/list-catalog";
import { loadCompanyChoices } from "../_shared/load-company-choices";
import { getServiceOwner } from "@/server/client-services/get-service-owner";
import { getServicesRoster } from "@/server/client-services/get-services-roster";
import { servicesHref } from "./_lib/services-href";
import { parseServicesSearch } from "./_lib/services-search";
import { AssignServiceDialog } from "./_components/AssignServiceDialog";
import { ServiceDrawerBody } from "./_components/ServiceDrawerBody";
import { ServiceDrawerFrame } from "./_components/ServiceDrawerFrame";
import { ServicesFamilyChips } from "./_components/ServicesFamilyChips";
import { ServicesTable } from "./_components/ServicesTable";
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
  let roster: Awaited<ReturnType<typeof getServicesRoster>>;
  try {
    roster = await getServicesRoster(ctx, { limit: ROSTER_PAGE_SIZE, page, status: search.status ?? "active", q: search.q, family: search.family });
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
  const [companyOptions, catalog] = await Promise.all([loadCompanyChoices(ctx), listCatalog(ctx)]);
  const variantOptions: SelectOption[] = catalog.families
    .filter((family) => family.isActive && !family.archivedAt)
    .flatMap((family) =>
      family.variants
        .filter((variant) => variant.isActive && !variant.archivedAt)
        .map((variant) => ({ value: variant.id, label: family.name + " · " + variant.name })),
    );
  const rows = roster.serviceRows.filter((row) => !search.family || row.familyName === search.family).map((row) => toServiceTableRow(row, search));
  // The drawer finds its service by id, whatever the status switch or search shows; read-only only when it was removed.
  const owner = search.service ? await getServiceOwner(ctx, search.service) : null;
  return (
    <>
      <PageHead
        title="Services"
        subtitle="What each client has engaged the firm for; services create deadlines and billing"
        actions={<AssignServiceDialog companies={companyOptions} variants={variantOptions} />}
      />
      <div className="tools">
        <div className="tools-l">
          <ServicesSwitches search={search} counts={roster.statusCounts} />
        </div>
        <ServicesFamilyChips search={search} families={roster.families.map((family) => family.name)} />
      </div>
      <section className="card" aria-label="Services">
        <ServicesTable
          rows={rows}
          showBilling={roster.showBilling}
          searchText={search.q ?? ""}
          filterLabels={serviceFilterLabels(search)}
          clearHref="/services"
          archived={search.status === "archived"}
          archivedHref={servicesHref(search, { status: search.status === "archived" ? "active" : "archived", service: undefined })}
          search={
            <Suspense fallback={null}>
              <InlineSearch maxLength={100} placeholder="Search companies or services" />
            </Suspense>
          }
        />
      </section>
      <Pager page={page} pageSize={roster.pageSize} total={roster.totalCompanies} baseHref={servicesHref(search, { service: undefined, page: undefined })} noun={["company", "companies"]} label="Company pages" />
      {search.service ? (
        <ServiceDrawerFrame closeHref={servicesHref(search, { service: undefined })}>
          {owner ? (
            <ServiceDrawerBody serviceId={search.service} companyId={owner.companyId} companyName={owner.companyName} archived={owner.archived} />
          ) : (
            <EmptyState title="Service not found" description="It may have been removed." />
          )}
        </ServiceDrawerFrame>
      ) : null}
    </>
  );
}
