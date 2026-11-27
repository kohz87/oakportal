import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, InlineSearch, PageHead, type SelectOption } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError, PermissionError } from "@/lib/errors";
import { listCatalog } from "@/server/catalog/list-catalog";
import { listCompanies } from "@/server/companies/list-companies";
import { getServiceOwner } from "@/server/client-services/get-service-owner";
import { getServicesRoster } from "@/server/client-services/get-services-roster";
import { servicesHref } from "./_lib/services-href";
import { parseServicesSearch } from "./_lib/services-search";
import { AssignServiceDialog } from "./_components/AssignServiceDialog";
import { ServiceDrawerBody } from "./_components/ServiceDrawerBody";
import { ServiceDrawerFrame } from "./_components/ServiceDrawerFrame";
import { ServicesFamilyChips } from "./_components/ServicesFamilyChips";
import { ServicesTable } from "./_components/ServicesTable";
import { toServiceTableRow } from "./_lib/to-service-table-row";
import { ServicesSwitches } from "./_components/ServicesSwitches";
import { ServicesSearchActive } from "./_components/ServicesSearchActive";

export const metadata: Metadata = { title: "Services · Oakportal" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const search = parseServicesSearch(await searchParams);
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
    roster = await getServicesRoster(ctx, { limit: 200, status: search.status ?? "active", q: search.q });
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
  const [companies, catalog] = await Promise.all([listCompanies(ctx, { limit: 500 }), listCatalog(ctx)]);
  const companyOptions: SelectOption[] = companies.rows.map((company) => ({ value: company.id, label: company.name }));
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
          <ServicesSearchActive search={search} />
        </div>
        <ServicesFamilyChips search={search} families={roster.families.map((family) => family.name)} />
      </div>
      <section className="card" aria-label="Services">
        <ServicesTable
          rows={rows}
          showBilling={roster.showBilling}
          archived={search.status === "archived"}
          archivedHref={servicesHref(search, { status: search.status === "archived" ? "active" : "archived", service: undefined })}
          search={
            <Suspense fallback={null}>
              <InlineSearch placeholder="Search companies or services" />
            </Suspense>
          }
        />
      </section>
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
