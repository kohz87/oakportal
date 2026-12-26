import type { Metadata } from "next";
import { ButtonLink, PageHead, SearchBox } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { countNoun } from "@/lib/labels/count-noun";
import { hasPermission } from "@/lib/permissions/has-permission";
import { mayClear } from "@/server/templates/clear/may-clear";
import { countTemplates } from "@/server/templates/count-templates";
import { findOlderConversions } from "@/server/templates/convert-word/find-older-conversions";
import { listTemplates } from "@/server/templates/list-templates";
import { templateDocumentCounts } from "@/server/templates/template-document-counts";
import { TEMPLATE_CATEGORY_OPTIONS } from "../_lib/template-options";
import { NewTemplateButton } from "./_components/NewTemplateButton";
import { OlderConversionChip } from "./_components/OlderConversionChip";
import { TemplatesHeadMenu } from "./_components/TemplatesHeadMenu";
import { TemplatesTable } from "./_components/TemplatesTable";
import { templateRows } from "./_lib/template-rows";

export const metadata: Metadata = { title: "Document templates · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The templates behind document generation. ?q= searches by name; ?cat= still narrows to one category, ?older=1 to those in use that an older converter made from Word.
export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const ctx = await requireCtx();
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const requested = typeof params.cat === "string" ? params.cat : "";
  const category = TEMPLATE_CATEGORY_OPTIONS.some((option) => option.value === requested) ? requested : "";
  const older = params.older === "1";
  const [found, counts, total, canCreate, canUpdate, canDelete, owner, conversions] = await Promise.all([
    listTemplates(ctx, { q: q || undefined, category: category || undefined }),
    templateDocumentCounts(ctx),
    countTemplates(ctx),
    hasPermission(ctx, "templates", "create"),
    hasPermission(ctx, "templates", "update"),
    hasPermission(ctx, "templates", "delete"),
    mayClear(ctx),
    findOlderConversions(ctx, { isActive: true }),
  ]);
  const rows = templateRows(older ? found.filter((row) => conversions.has(row.id)) : found, counts);
  return (
    <>
      <PageHead
        title="Document templates"
        subtitle={countNoun(total, "template") + " used by document generation"}
        actions={
          <>
            {canCreate ? <ButtonLink href="/setup/templates/new-from-sections">New from sections</ButtonLink> : null}
            <NewTemplateButton />
            {owner && total > 0 ? <TemplatesHeadMenu /> : null}
          </>
        }
      />
      <section className="card tick-list">
        <TemplatesTable
          rows={rows}
          search={q}
          category={category}
          older={older}
          canCreate={canCreate}
          canUpdate={canUpdate}
          canDelete={canDelete}
          toolbar={
            <>
              <form method="get" action="/setup/templates" role="search" className="tools-search">
                <SearchBox key={q} name="q" placeholder="Search templates" defaultValue={q} />
                {category ? <input type="hidden" name="cat" value={category} /> : null}
                {older ? <input type="hidden" name="older" value="1" /> : null}
              </form>
              <OlderConversionChip count={conversions.size} on={older} search={q} category={category} />
            </>
          }
        />
        {rows.length > 0 ? <span className="foot-note">Choose Use template, then open a template to generate a document from it.</span> : null}
      </section>
    </>
  );
}
