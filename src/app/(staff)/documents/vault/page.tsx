import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import { requireCtx } from "@/lib/auth/require-ctx";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { VaultFilterForm } from "./_components/VaultFilterForm";
import { VaultQueueTable } from "./_components/VaultQueueTable";
import { VaultRequestButton } from "./_components/VaultRequestButton";
import { VaultStatusTiles } from "./_components/VaultStatusTiles";
import { VaultViewTabs } from "./_components/VaultViewTabs";
import { readVaultListParams } from "./_lib/read-vault-list-params";
import { toQueueRow } from "./_lib/to-queue-row";

export const metadata: Metadata = { title: "Document vault · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The vault queue: every file, with status tiles, filters, search inside the text of pages, and a column chooser.
export default async function Page({ searchParams }: PageProps) {
  const params = readVaultListParams(await searchParams);
  const ctx = await requireCtx();
  const [list, companies] = await Promise.all([
    listVaultDocuments(ctx, {
      status: params.status,
      category: params.category ? (params.category as DocumentCategory) : null,
      companyId: params.companyId || null,
      q: params.q || undefined,
    }),
    listVaultCompanyOptions(ctx),
  ]);
  const rows = list.rows.map(toQueueRow);
  const categories = Object.values(DocumentCategory).map((value) => ({ value, label: humanizeEnum(value) }));
  const total = list.counts.all;
  return (
    <>
      <PageHead
        breadcrumb="Documents"
        title="Document vault"
        subtitle={`${total} ${total === 1 ? "document" : "documents"}`}
        actions={
          <>
            <VaultRequestButton companies={companies.map((company) => ({ value: company.id, label: company.name }))} />
            <ButtonLink href="/documents/vault/upload" variant="primary" icon="upload">
              Upload
            </ButtonLink>
          </>
        }
      />
      <VaultViewTabs params={params} />
      <VaultStatusTiles counts={list.counts} params={params} />
      <section className="card">
        <VaultFilterForm
          params={params}
          companies={companies.map((company) => ({ value: company.id, label: company.name }))}
          categories={categories}
        />
        <VaultQueueTable rows={rows} q={params.q} />
        {list.total > rows.length ? (
          <p className="foot-note">
            Showing the first {rows.length} of {list.total} documents. Narrow the filters to see the rest.
          </p>
        ) : null}
      </section>
    </>
  );
}
