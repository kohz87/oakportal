import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyClear, EmptyState, InlineSearch, PageHead, describeEmpty } from "@/components/ui";
import { firstParam } from "@/lib/url/first-param";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listCatalog } from "@/server/catalog/list-catalog";
import { FamilyFormDialog } from "./_components/FamilyFormDialog";
import { FamilySection } from "./_components/FamilySection";
import { filterFamiliesBySearch } from "./_lib/filter-families-by-search";
import { listAttachableRules } from "./_lib/list-attachable-rules";

export const metadata: Metadata = { title: "Service catalog · Oakportal" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = firstParam((await searchParams).q)?.trim().slice(0, 100) ?? "";
  const ctx = await requireCtx();
  const [catalog, rules] = await Promise.all([listCatalog(ctx, {}), listAttachableRules(ctx)]);
  const shown = filterFamiliesBySearch(catalog.families, q);
  const empty = describeEmpty({
    noun: "service families",
    search: q,
    firstRun: { title: "No service families yet", hint: "Add a family, then its variants, then attach the deadline rules each variant uses." },
  });
  return (
    <>
      <PageHead
        title="Service catalog"
        subtitle="Service families and their variants, with the scope of work and default fees"
        actions={<FamilyFormDialog triggerLabel="Add service family" triggerIcon="plus" primary />}
      />
      {catalog.families.length > 0 ? (
        <div className="tools">
          <div className="tools-search">
            <Suspense fallback={null}>
              <InlineSearch maxLength={100} placeholder="Search families and variants" />
            </Suspense>
          </div>
        </div>
      ) : null}
      {shown.length === 0 ? (
        <EmptyState title={empty.title} description={empty.hint} action={<EmptyClear empty={empty} href="/setup/catalog" />} />
      ) : (
        <div className="list">
          {shown.map((family) => (
            <FamilySection key={family.id} family={family} rules={rules} />
          ))}
        </div>
      )}
    </>
  );
}
