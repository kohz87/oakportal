import type { Metadata } from "next";
import { ButtonLink, PageHead, Pager } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import { readClampedPage } from "@/lib/sort/read-clamped-page";
import { readPage } from "@/lib/url/read-page";
import { requireCtx } from "@/lib/auth/require-ctx";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { getVaultAiState } from "@/server/vault/get-vault-ai-state";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { VaultFilterForm } from "./_components/VaultFilterForm";
import { VaultFoldersView } from "./_components/VaultFoldersView";
import { VaultMoreFilters } from "./_components/VaultMoreFilters";
import { VaultNoAiNotice } from "./_components/VaultNoAiNotice";
import { VaultQueueTable } from "./_components/VaultQueueTable";
import { VaultRequestButton } from "./_components/VaultRequestButton";
import { VaultSearchView } from "./_components/VaultSearchView";
import { VaultStatusTiles } from "./_components/VaultStatusTiles";
import { VaultViewTabs } from "./_components/VaultViewTabs";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { readVaultListParams } from "./_lib/read-vault-list-params";
import { buildVaultHref } from "./_lib/vault-href";
import { vaultFilterLabels } from "./_lib/vault-filter-labels";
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
  const [list, companyRows, aiState] = await Promise.all([
    params.view === "queue"
      ? readClampedPage(page, VAULT_PAGE_SIZE, (shown) => listVaultDocuments(ctx, {
          status: params.status,
          category: params.category ? (params.category as DocumentCategory) : null,
          companyId: params.companyId || null,
          q: params.q || undefined,
          limit: VAULT_PAGE_SIZE,
          page: shown,
          sort: params.sort,
          withCounts: true,
        }))
      : Promise.resolve(null),
    loadCompanyChoices(ctx, [params.companyId]),
    getVaultAiState(ctx),
  ]);
  const aiAvailable = aiState === "ready";
  // The first few companies plus the one filtered on; the pickers find any other company by typing.
  const companies = companyRows ?? [];
  const categories = Object.values(DocumentCategory).map((value) => ({ value, label: humanizeEnum(value) }));
  return (
    <>
      <PageHead
        title="Document vault"
        subtitle={aiAvailable ? "AI reads, classifies and extracts every document; you approve what it found" : "Upload, file and find your documents"}
        actions={
          <>
            <VaultRequestButton companies={companies} />
            <ButtonLink href="/documents/vault/upload" variant="primary" icon="upload">
              Upload
            </ButtonLink>
          </>
        }
      />
      {aiAvailable ? null : <VaultNoAiNotice place="list" needsDefault={aiState === "needsDefault"} />}
      <div className="tools">
        <VaultViewTabs params={params} />
      </div>
      {list ? (
        <>
          <VaultStatusTiles counts={list.counts} params={params} aiAvailable={aiAvailable} />
          <section className="card">
            <VaultQueueTable
              rows={list.rows.map(toQueueRow)}
              q={params.q}
              toolbar={<VaultFilterForm params={params} companies={companies} categories={categories} />}
              more={<VaultMoreFilters params={params} companies={companies} categories={categories} />}
              filterLabels={vaultFilterLabels(params, companies, categories)}
              clearHref={buildVaultHref(params, { q: "", status: "all", category: "", companyId: "" })}
              sort={{ current: params.sort, baseHref: buildVaultHref(params, { sort: undefined }), presorted: true }}
            />
            <Pager page={list.page} pageSize={VAULT_PAGE_SIZE} total={list.total} baseHref={buildVaultHref(params, {})} noun={["document", "documents"]} />
          </section>
        </>
      ) : params.view === "folders" ? (
        <VaultFoldersView ctx={ctx} params={params} companies={companies} page={page} />
      ) : (
        <VaultSearchView ctx={ctx} params={params} />
      )}
    </>
  );
}
