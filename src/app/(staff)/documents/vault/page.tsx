import type { Metadata } from "next";
import { ButtonLink, PageHead, Pager } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import { readPage } from "@/lib/url/read-page";
import { requireCtx } from "@/lib/auth/require-ctx";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { VAULT_COMPANY_OPTION_CAP } from "@/server/vault/option-cap";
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
import { buildVaultHref } from "./_lib/vault-href";
import { toQueueRow } from "./_lib/to-queue-row";

const VAULT_PAGE_SIZE = 50;

export const metadata: Metadata = { title: "Document vault · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The vault: the processing queue, client folders and search inside documents.
export default async function Page({ searchParams }: PageProps) {
  const rawParams = await searchParams;
  const params = readVaultListParams(rawParams);
  const page = readPage(rawParams.page);
  const ctx = await requireCtx();
  const [list, companyRows] = await Promise.all([
    params.view === "queue"
      ? listVaultDocuments(ctx, {
          status: params.status,
          category: params.category ? (params.category as DocumentCategory) : null,
          companyId: params.companyId || null,
          q: params.q || undefined,
          limit: VAULT_PAGE_SIZE,
          page,
        })
      : Promise.resolve(null),
    listVaultCompanyOptions(ctx, { includeIds: params.companyId ? [params.companyId] : [] }),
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
            <Pager page={page} pageSize={VAULT_PAGE_SIZE} total={list.total} baseHref={buildVaultHref(params, {})} noun={["document", "documents"]} />
            {companyRows.length >= VAULT_COMPANY_OPTION_CAP ? (
              <p className="foot-note">The company filter lists the first {VAULT_COMPANY_OPTION_CAP} companies. To see the documents of another company, open its Documents tab.</p>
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
