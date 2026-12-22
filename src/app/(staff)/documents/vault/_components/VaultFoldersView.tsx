import Link from "next/link";
import { EmptyState, Icon, Pager, Pill } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { loadCompanyNames } from "../../../_shared/load-company-names";
import { readCompanyScope } from "../../../_shared/read-company-scope";
import { clampPage } from "@/lib/sort/clamp-page";
import { formatDate } from "@/lib/time/format";
import { readableFileName } from "@/lib/labels/readable-file-name";
import type { DocumentCategory } from "@/generated/prisma/enums";
import { countVaultFolders } from "@/server/vault/count-vault-folders";
import { folderMatchOf } from "@/server/vault/folder-match-of";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadVaultFolderGroups } from "@/server/vault/load-vault-folder-groups";
import type { VaultFolderKey } from "@/server/vault/vault-folder-map";
import { queueStatusLabel } from "@/server/vault/queue-status-label";
import type { PipelineStatus } from "@/generated/prisma/enums";
import { buildVaultHref } from "../_lib/vault-href";
import { VaultFolderClientPicker } from "./VaultFolderClientPicker";
import { queueStatusTone } from "../_lib/queue-status-tone";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultFoldersViewProps {
  ctx: Ctx;
  params: VaultListParams;
  companies: { value: string; label: string }[];
  /** The page of the open folder's documents, from 1. */
  page?: number;
}

const FOLDER_PAGE_SIZE = 50;

// Client folders: one client's documents, grouped into the mockup's seven folders (the eleven categories are mapped onto them).
export async function VaultFoldersView({ ctx, params, companies, page = 1 }: VaultFoldersViewProps) {
  // The client comes from the company picked in the top bar (or ?companyId=). With none picked the view asks for one,
  // instead of quietly showing whichever client comes first.
  const companyId = params.companyId || (await readCompanyScope(ctx)) || "";
  if (!companyId) {
    return (
      <section className="card vault-pick-client">
        <EmptyState title="Pick a client to see their folders" description="Each client has their own folders. Choose one below, or pick a company in the top bar." />
        <VaultFolderClientPicker companies={companies} />
      </section>
    );
  }
  // The folder counts come from one grouped count over every document of the client; only the open folder's documents are listed.
  const groups = await loadVaultFolderGroups(ctx, companyId);
  const folders = countVaultFolders(groups);
  const open = params.folder || folders.find((entry) => entry.count > 0)?.folder || folders[0].folder;
  const match = folderMatchOf(groups, open as VaultFolderKey).map((entry) => ({ category: entry.category as DocumentCategory | null, documentType: entry.documentType }));
  // The open folder's count is known before its documents are read, so a page past the end reads the last page.
  const openCount = folders.find((entry) => entry.folder === open)?.count ?? 0;
  const current = clampPage(page, openCount, FOLDER_PAGE_SIZE);
  const list = companyId && match.length > 0 ? await listVaultDocuments(ctx, { companyId, folderMatch: match, limit: FOLDER_PAGE_SIZE, page: current, withCounts: false }) : { rows: [], total: 0 };
  const docs = list.rows;
  // The picker list holds only the first few companies, so a client outside it is named on its own.
  const listed = companies.find((company) => company.value === companyId)?.label;
  const companyName = shortCompanyName(listed ?? (companyId ? (await loadCompanyNames(ctx, [companyId])).get(companyId) : undefined) ?? "Client");
  return (
    <div className="row">
      <nav className="card vault-folders" aria-label="Folders">
        <span className="vault-folders-h" title="SharePoint mirroring comes after launch">
          {companyName} folders
        </span>
        {folders.map(({ folder, count }) => (
          <Link
            key={folder}
            href={buildVaultHref({ ...params, companyId }, { folder })}
            className={"nav-sub" + (folder === open ? " on" : "")}
            aria-current={folder === open ? "page" : undefined}
          >
            <span className="row-center">
              <Icon name="folder" size={16} />
              {folder}
            </span>
            <span className="mut">{count || ""}</span>
          </Link>
        ))}
        <span className="vault-folders-note">Pick another client with the company selector in the top bar.</span>
      </nav>
      <section className="card grow">
        <h2>{open}</h2>
        <div className="grid min-230">
          {docs.map((doc) => {
            const label = queueStatusLabel(doc.pipelineStatus as PipelineStatus, doc.financialStatus);
            return (
              <Link key={doc.id} href={"/documents/vault/" + doc.id} className="card vault-folder-doc">
                <span className="vault-folder-doc-h">
                  <Pill tone="red">{(doc.fileName.split(".").pop() ?? "").toUpperCase().slice(0, 4)}</Pill>
                  <Pill tone={queueStatusTone(label)}>{label}</Pill>
                </span>
                <b title={doc.fileName}>{readableFileName({ fileName: doc.fileName, originalFileName: doc.originalFileName, category: doc.category, companyName: doc.companyName, createdAt: doc.createdAt })}</b>
                <span className="mut">{formatDate(doc.createdAt)}</span>
              </Link>
            );
          })}
        </div>
        {docs.length === 0 ? <div className="empty">No documents in this folder</div> : null}
        <Pager page={current} pageSize={FOLDER_PAGE_SIZE} total={list.total} baseHref={buildVaultHref({ ...params, companyId, folder: open }, {})} noun={["document", "documents"]} label="Folder pages" />
      </section>
    </div>
  );
}
