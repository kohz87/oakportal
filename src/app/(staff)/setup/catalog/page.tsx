import type { Metadata } from "next";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listCatalog } from "@/server/catalog/list-catalog";
import { FamilyFormDialog } from "./_components/FamilyFormDialog";
import { FamilySection } from "./_components/FamilySection";
import { listAttachableRules } from "./_lib/list-attachable-rules";

export const metadata: Metadata = { title: "Service catalog · Oakportal" };

export default async function Page() {
  const ctx = await requireCtx();
  const [catalog, rules] = await Promise.all([listCatalog(ctx, {}), listAttachableRules(ctx)]);
  return (
    <>
      <PageHead
        breadcrumb="Setup · Services"
        title="Service catalog"
        subtitle="Service families and their variants, with the scope of work and default fees"
        actions={<FamilyFormDialog triggerLabel="Add service family" triggerIcon="plus" primary />}
      />
      {catalog.families.length === 0 ? (
        <EmptyState
          title="No service families yet"
          description="Add a family, then its variants, then attach the deadline rules each variant uses."
        />
      ) : (
        <div className="list">
          {catalog.families.map((family) => (
            <FamilySection key={family.id} family={family} rules={rules} />
          ))}
        </div>
      )}
    </>
  );
}
