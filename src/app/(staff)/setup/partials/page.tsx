import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listPartials } from "@/server/templates/list-partials";
import { partialUsageCounts } from "@/server/templates/partial-usage";
import { listWordSections } from "@/server/templates/word-section/list-word-sections";
import { ConvertAllSections } from "./_components/ConvertAllSections";
import { NewPartialButton } from "./_components/NewPartialButton";
import { PartialsTable } from "./_components/PartialsTable";
import { partialRows } from "./_lib/partial-rows";

export const metadata: Metadata = { title: "Sections · Oakportal" };

// Reusable wording placed inside templates and scopes of work, with the Columns chooser and an Edit button on each row. Sections that are still Word files are marked, and can be converted together.
export default async function Page() {
  const ctx = await requireCtx();
  const [partials, usage, word, canUpdate] = await Promise.all([listPartials(ctx), partialUsageCounts(ctx), listWordSections(ctx), hasPermission(ctx, "partials", "update")]);
  const rows = partialRows(partials, usage, new Set(word.map((section) => section.id)));
  return (
    <>
      <PageHead
        title="Sections"
        subtitle="Reusable wording: parts of templates and scopes of work"
        actions={
          <>
            {canUpdate && ctx.actor !== "agent" ? <ConvertAllSections count={word.length} /> : null}
            <NewPartialButton />
          </>
        }
      />
      <section className="card">
        <PartialsTable rows={rows} />
      </section>
    </>
  );
}
