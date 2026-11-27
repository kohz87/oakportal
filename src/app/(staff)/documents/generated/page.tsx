import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { countGeneratedDocuments } from "@/server/generation/count-generated-documents";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { GeneratedSearchForm } from "./_components/GeneratedSearchForm";
import { GeneratedStatusChips } from "./_components/GeneratedStatusChips";
import { GeneratedTable } from "./_components/GeneratedTable";
import { readGeneratedFilters } from "./_lib/read-generated-filters";

export const metadata: Metadata = { title: "Document generation · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Generated documents with a status control and search; archived ones show only under Archived. Finalize and send for signing from the document page.
export default async function Page({ searchParams }: PageProps) {
  const filters = readGeneratedFilters(await searchParams);
  const ctx = await requireCtx();
  const [rows, counts] = await Promise.all([listGeneratedDocuments(ctx, filters), countGeneratedDocuments(ctx)]);
  return (
    <>
      <PageHead
        title="Document generation"
        subtitle="Documents made from your templates; finalize, then send for signing"
        actions={
          <ButtonLink href="/documents/generate" variant="primary" icon="plus">
            Generate documents
          </ButtonLink>
        }
      />
      <div className="tools">
        <GeneratedStatusChips filters={filters} counts={counts} />
      </div>
      <section className="card" aria-label="Generated documents">
        <GeneratedTable rows={rows} statusFilter={filters.status} toolbar={<GeneratedSearchForm filters={filters} />} />
      </section>
    </>
  );
}
