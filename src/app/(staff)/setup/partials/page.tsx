import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listPartials } from "@/server/templates/list-partials";
import { partialUsageCounts } from "@/server/templates/partial-usage";
import { NewPartialButton } from "./_components/NewPartialButton";
import { PartialsTable } from "./_components/PartialsTable";
import { partialRows } from "./_lib/partial-rows";

export const metadata: Metadata = { title: "Sections · Oakportal" };

// Reusable wording placed inside templates, with the Columns chooser and an Edit button on each row.
export default async function Page() {
  const ctx = await requireCtx();
  const [partials, usage, canDelete] = await Promise.all([listPartials(ctx), partialUsageCounts(ctx), hasPermission(ctx, "partials", "delete")]);
  const rows = partialRows(partials, usage);
  return (
    <>
      <PageHead title="Sections" subtitle="Reusable wording placed inside templates" actions={<NewPartialButton />} />
      <section className="card">
        <PartialsTable rows={rows} canDelete={canDelete} />
      </section>
    </>
  );
}
