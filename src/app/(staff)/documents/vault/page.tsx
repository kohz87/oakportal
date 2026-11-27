import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import { requireCtx } from "@/lib/auth/require-ctx";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { VaultFilterForm } from "./_components/VaultFilterForm";
import { VaultFoldersView } from "./_components/VaultFoldersView";
import { VaultMoreFilters } from "./_components/VaultMoreFilters";
import { VaultQueueTable } from "./_components/VaultQueueTable";
import { VaultRequestButton } from "./_components/VaultRequestButton";
import { VaultSearchView } from "./_components/VaultSearchView";
import { VaultStatusTiles } from "./_components/VaultStatusTiles";
import { VaultViewTabs } from "./_components/VaultViewTabs";
import { readVaultListParams } from "./_lib/read-vault-list-params";
import { toQueueRow } from "./_lib/to-queue-row";

export const metadata: Metadata = { title: "Document vault · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The vault: the processing queue, client folders and search inside documents.
export default async function Page({ searchParams }: PageProps) {
  const params = readVaultListParams(await searchParams);
  const ctx = await requireCtx();
  const [list, companyRows] = await Promise.all([
    params.view === "queue"
      ? listVaultDocuments(ctx, {
          status: params.status,
          category: params.category ? (params.category as DocumentCategory) : null,
          companyId: params.companyId || null,
          q: params.q || undefined,
        })
      : Promise.resolve(null),
    listVaultCompanyOptions(ctx),
  ]);
  const companies = companyRows.map((company) => ({ value: company.id, label: company.name }));
  const categories = Object.values(DocumentCategory).map((value) => ({ value, label: humanizeEnum(value) }));
  return (
    <>
      <PageHead
        title="Document vault"
        subtitle="AI reads, classifies and extracts every document; you approve what it found"
        actions={
          <>
            <VaultRequestButton companies={companies} />
            <ButtonLink href="/documents/vault/upload" variant="primary" icon="upload">
              Upload
            </ButtonLink>
          </>
        }
      />
      <div className="tools">
        <VaultViewTabs params={params} />
      </div>
      {list ? (
        <>
          <VaultStatusTiles counts={list.counts} params={params} />
          <section className="card">
            <VaultQueueTable
              rows={list.rows.map(toQueueRow)}
              q={params.q}
              toolbar={<VaultFilterForm params={params} companies={companies} categories={categories} />}
              more={<VaultMoreFilters params={params} companies={companies} categories={categories} />}
            />
            {list.total > list.rows.length ? (
              <p className="foot-note">
                Showing the first {list.rows.length} of {list.total} documents. Narrow the filters to see the rest.
              </p>
            ) : null}
          </section>
        </>
      ) : params.view === "folders" ? (
        <VaultFoldersView ctx={ctx} params={params} companies={companies} />
      ) : (
        <VaultSearchView ctx={ctx} params={params} />
      )}
    </>
  );
}
