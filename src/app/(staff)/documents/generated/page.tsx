import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { GeneratedSearchForm } from "./_components/GeneratedSearchForm";
import { GeneratedStatusChips } from "./_components/GeneratedStatusChips";
import { GeneratedTable } from "./_components/GeneratedTable";
import { readGeneratedFilters } from "./_lib/read-generated-filters";

export const metadata: Metadata = { title: "Document generation · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Generated documents with status chips and search; archived ones show only under the Archived chip. Finalise and send for signing from the document page.
export default async function Page({ searchParams }: PageProps) {
  const filters = readGeneratedFilters(await searchParams);
  const ctx = await requireCtx();
  const rows = await listGeneratedDocuments(ctx, filters);
  return (
    <>
      <PageHead
        breadcrumb="Documents"
        title="Document generation"
        subtitle="Documents made from your templates; finalize, then send for signing"
        actions={
          <ButtonLink href="/documents/generate" variant="primary" icon="plus">
            Generate documents
          </ButtonLink>
        }
      />
      <section className="card" aria-label="Generated documents">
        <div className="tools">
          <GeneratedStatusChips filters={filters} />
          <GeneratedSearchForm filters={filters} />
        </div>
        <GeneratedTable rows={rows} />
      </section>
    </>
  );
}

