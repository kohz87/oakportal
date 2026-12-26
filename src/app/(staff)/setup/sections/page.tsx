import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import { listSectionUsers } from "@/server/templates/library/list-section-users";
import { AddSectionButton } from "./_components/AddSectionButton";
import { SectionsTable } from "./_components/SectionsTable";
import { sectionRows } from "./_lib/section-rows";

export const metadata: Metadata = { title: "Sections · Oakportal" };

// The section library: the parts of a document any template can take, with their kind, how they start and where they are used.
export default async function Page() {
  const ctx = await requireCtx();
  const [sections, users, mayCreate] = await Promise.all([listLibrarySections(ctx), listSectionUsers(ctx), hasPermission(ctx, "partials", "create")]);
  const canCreate = mayCreate && ctx.actor !== "agent";
  return (
    <>
      <PageHead title="Sections" subtitle="Parts of a document you can use again in any template" actions={canCreate && sections.length > 0 ? <AddSectionButton /> : null} />
      <section className="card tpl-lib-list">
        <SectionsTable rows={sectionRows(sections, users)} canCreate={canCreate} />
      </section>
    </>
  );
}
