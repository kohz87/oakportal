import { Card, EmptyState } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadClientsFolderName } from "@/server/sharepoint/load-clients-folder-name";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { listRequestContacts } from "@/server/requests/list-request-contacts";
import { listRequestsForCompany } from "@/server/requests/list-requests-for-company";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadCompanyGenerated } from "./documents/load-company-generated";
import { DocumentDropZone } from "./documents/DocumentDropZone";
import { RequestDocumentsButton } from "./documents/RequestDocumentsButton";
import { RequestsCard } from "./documents/RequestsCard";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import { SharePointFolderCard } from "./documents/SharePointFolderCard";
import type { SharePointFolderView } from "./documents/sharepoint-folder-view";
import { toGeneratedRows } from "./documents/to-generated-rows";
import { toVaultRows } from "./documents/to-vault-rows";
import { VaultDocumentsTable } from "./documents/VaultDocumentsTable";

// The most vault files the tab reads; the generated documents come as many as that list gives (200).
const VAULT_READ_LIMIT = 500;
const GENERATED_READ_LIMIT = 200;

export interface DocumentsTabProps {
  companyId: string;
  ctx: Ctx;
  /** The mapped SharePoint folder, if the company has one. */
  folder: SharePointFolderView | null;
}

// The company's Documents tab: the vault with its drop zone and request button, then open requests and the SharePoint folder. Generated documents sit in the same table.
export async function DocumentsTab({ companyId, ctx, folder }: DocumentsTabProps) {
  try {
    const [vault, requests, contacts, generated, envelopes, canEdit, ready, clientsFolder] = await Promise.all([
      listVaultDocuments(ctx, { companyId, withCounts: false, limit: VAULT_READ_LIMIT }),
      listRequestsForCompany(ctx, companyId),
      listRequestContacts(ctx, companyId),
      loadCompanyGenerated(ctx, companyId),
      loadIfPermitted(() => listEnvelopes(ctx, { companyId, status: "COMPLETED" })),
      hasPermission(ctx, "companies", "update"),
      loadSharePointConnector(ctx).then((connector) => connector !== null),
      loadClientsFolderName(ctx),
    ]);
    // Newest first across both kinds, so a document made today is on the first page whatever the vault holds.
    const rows = [...toVaultRows(vault.rows), ...toGeneratedRows(generated ?? [])].sort((a, b) => b.dateMs - a.dateMs);
    // The tab reads the newest of each kind; when either list was longer, say so rather than let the counts and the pages look complete.
    const vaultCut = vault.total > vault.rows.length;
    // A full read may or may not have left some out, so ask for the one that would come next.
    const generatedCut = generated?.length === GENERATED_READ_LIMIT && (await listGeneratedDocuments(ctx, { companyId, limit: 1, page: GENERATED_READ_LIMIT + 1 })).length > 0;
    const cut = vaultCut || generatedCut;
    const inCategory = (category: string) => vault.rows.filter((doc) => doc.category === category).length;
    return (
      <div className="row">
        <div className="grow">
          <Card
            title="Documents"
            subtitle={rows.length + (cut ? "+" : "") + (rows.length === 1 ? " document" : " documents") + " · vault and generated"}
            actions={<RequestDocumentsButton companyId={companyId} contacts={contacts} />}
          >
            <DocumentDropZone companyId={companyId} />
            <VaultDocumentsTable rows={rows} vaultCut={vaultCut} generatedCut={generatedCut} />
            {cut ? <p className="foot-note">The newest documents of each kind are listed here. Open the Vault or Generated documents page for the rest.</p> : null}
          </Card>
        </div>
        <div className="side-col">
          <RequestsCard companyId={companyId} requests={requests} />
          <SharePointFolderCard
            companyId={companyId}
            folder={folder}
            clientsFolder={clientsFolder}
            ready={ready}
            canEdit={canEdit}
            treasury={inCategory("TREASURY")}
            corporateSecretarial={inCategory("CORPORATE_SECRETARIAL")}
            generated={generated ? generated.length : null}
            signed={envelopes?.total ?? 0}
            vaultCut={vaultCut}
            generatedCut={generatedCut}
          />
        </div>
      </div>
    );
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <section className="card">
          <EmptyState title="You cannot see these documents" description={err.message} />
        </section>
      );
    }
    throw err;
  }
}
