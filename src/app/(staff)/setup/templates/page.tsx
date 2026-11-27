import type { Metadata } from "next";
import { PageHead, SearchBox } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listTemplates } from "@/server/templates/list-templates";
import { templateDocumentCounts } from "@/server/templates/template-document-counts";
import { TEMPLATE_CATEGORY_OPTIONS } from "../_lib/template-options";
import { NewTemplateButton } from "./_components/NewTemplateButton";
import { TemplatesTable } from "./_components/TemplatesTable";
import { templateRows } from "./_lib/template-rows";

export const metadata: Metadata = { title: "Document templates · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The Word templates behind document generation. ?q= searches by name; ?cat= still narrows to one category.
export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const ctx = await requireCtx();
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const requested = typeof params.cat === "string" ? params.cat : "";
  const category = TEMPLATE_CATEGORY_OPTIONS.some((option) => option.value === requested) ? requested : "";
  const [found, counts] = await Promise.all([
    listTemplates(ctx, { q: q || undefined, category: category || undefined }),
    templateDocumentCounts(ctx),
  ]);
  const rows = templateRows(found, counts);
  return (
    <>
      <PageHead
        title="Document templates"
        subtitle={rows.length + " Word templates used by document generation"}
        actions={<NewTemplateButton />}
      />
      <section className="card">
        <TemplatesTable
          rows={rows}
          toolbar={
            <form method="get" action="/setup/templates" role="search" className="tools-search">
              <SearchBox name="q" placeholder="Search templates" defaultValue={q} />
              {category ? <input type="hidden" name="cat" value={category} /> : null}
            </form>
          }
        />
        <span className="foot-note">Open a template to generate from it, or use Edit to change it and preview the PDF.</span>
      </section>
    </>
  );
}
