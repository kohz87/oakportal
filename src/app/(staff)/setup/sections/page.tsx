import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import { listSectionUsers } from "@/server/templates/library/list-section-users";
import { listWordSections } from "@/server/templates/word-section/list-word-sections";
import { AddSectionButton } from "./_components/AddSectionButton";
import { ConvertAllSections } from "./_components/ConvertAllSections";
import { SectionsTable } from "./_components/SectionsTable";
import { sectionRows } from "./_lib/section-rows";

export const metadata: Metadata = { title: "Sections · Oakportal" };

// The section library: the parts of a document any template can take, with their kind, how they start and where they are used. Those that are still Word files are marked, and can be converted together.
export default async function Page() {
  const ctx = await requireCtx();
  const [sections, users, word, mayCreate, mayUpdate, mayDelete] = await Promise.all([listLibrarySections(ctx), listSectionUsers(ctx), listWordSections(ctx), hasPermission(ctx, "partials", "create"), hasPermission(ctx, "partials", "update"), hasPermission(ctx, "partials", "delete")]);
  const canCreate = mayCreate && ctx.actor !== "agent";
  return (
    <>
      <PageHead
        title="Sections"
        subtitle="Parts of a document you can use again in any template"
        actions={
          <>
            {canCreate && sections.length > 0 ? <AddSectionButton /> : null}
            {mayUpdate && ctx.actor !== "agent" ? <ConvertAllSections count={word.length} /> : null}
          </>
        }
      />
      <section className="card tpl-lib-list tick-list">
        <SectionsTable rows={sectionRows(sections, users, new Set(word.map((one) => one.id)))} canCreate={canCreate} canDelete={mayDelete && ctx.actor !== "agent"} />
      </section>
    </>
  );
}
