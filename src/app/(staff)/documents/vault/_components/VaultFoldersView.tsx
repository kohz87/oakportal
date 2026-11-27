import Link from "next/link";
import { Icon, Pill } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import type { Ctx } from "@/lib/ctx/types";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { readCompanyScope } from "../../../_shared/read-company-scope";
import { formatDate } from "@/lib/time/format";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { queueStatusLabel } from "@/server/vault/queue-status-label";
import type { PipelineStatus } from "@/generated/prisma/enums";
import { buildVaultHref } from "../_lib/vault-href";
import { queueStatusTone } from "../_lib/queue-status-tone";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultFoldersViewProps {
  ctx: Ctx;
  params: VaultListParams;
  companies: { value: string; label: string }[];
}

// Client folders: one client's documents, grouped into a folder per category.
export async function VaultFoldersView({ ctx, params, companies }: VaultFoldersViewProps) {
  // The client comes from the company picked in the top bar (or ?companyId=); with none picked, the first client.
  const companyId = params.companyId || (await readCompanyScope(ctx)) || companies[0]?.value || "";
  const list = companyId ? await listVaultDocuments(ctx, { companyId, limit: 500 }) : { rows: [] };
  const countOf = (category: string) => list.rows.filter((row) => row.category === category).length;
  const categories = Object.values(DocumentCategory);
  const open = params.folder || categories.find((category) => countOf(category) > 0) || categories[0];
  const docs = list.rows.filter((row) => row.category === open);
  const companyName = shortCompanyName(companies.find((company) => company.value === companyId)?.label ?? "Client");
  return (
    <div className="row">
      <nav className="card vault-folders" aria-label="Folders">
        <span className="vault-folders-h" title="SharePoint mirroring comes after launch">
          {companyName} folders
        </span>
        {categories.map((category) => (
          <Link
            key={category}
            href={buildVaultHref({ ...params, companyId }, { folder: category })}
            className={"nav-sub" + (category === open ? " on" : "")}
            aria-current={category === open ? "page" : undefined}
          >
            <span className="row-center">
              <Icon name="folder" size={16} />
              {humanizeEnum(category)}
            </span>
            <span className="mut">{countOf(category) || ""}</span>
          </Link>
        ))}
        <span className="vault-folders-note">Pick another client with the company selector.</span>
      </nav>
      <section className="card grow">
        <h2>{humanizeEnum(open)}</h2>
        <div className="grid min-230">
          {docs.map((doc) => {
            const label = queueStatusLabel(doc.pipelineStatus as PipelineStatus);
            return (
              <Link key={doc.id} href={"/documents/vault/" + doc.id} className="card vault-folder-doc">
                <span className="vault-folder-doc-h">
                  <Pill tone="red">{(doc.fileName.split(".").pop() ?? "").toUpperCase().slice(0, 4)}</Pill>
                  <Pill tone={queueStatusTone(label)}>{label}</Pill>
                </span>
                <b>{doc.fileName}</b>
                <span className="mut">{formatDate(doc.createdAt)}</span>
              </Link>
            );
          })}
        </div>
        {docs.length === 0 ? <div className="empty">No documents in this folder</div> : null}
      </section>
    </div>
  );
}
