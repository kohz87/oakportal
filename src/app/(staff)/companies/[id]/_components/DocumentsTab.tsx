import { Card, ClipName, EmptyState } from "@/components/ui";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listRequestContacts } from "@/server/requests/list-request-contacts";
import { listRequestsForCompany } from "@/server/requests/list-requests-for-company";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadCompanyGenerated } from "./documents/load-company-generated";
import { DocumentDropZone } from "./documents/DocumentDropZone";
import { RequestDocumentsButton } from "./documents/RequestDocumentsButton";
import { RequestsCard } from "./documents/RequestsCard";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import { SharePointFolderCard } from "./documents/SharePointFolderCard";
import { toGeneratedRows } from "./documents/to-generated-rows";
import { toVaultRows } from "./documents/to-vault-rows";
import { VaultDocumentsTable } from "./documents/VaultDocumentsTable";

export interface DocumentsTabProps {
  companyId: string;
  ctx: Ctx;
  /** The mapped SharePoint folder name, if the company has one. */
  folderName: string | null;
  /** The company's legal name; the card words use its short name ("Kopi Lane's vault"). */
  companyName: string;
}

// The company's Documents tab: the vault with its drop zone and request button, then open requests and the SharePoint folder. Generated documents sit in the same table.
export async function DocumentsTab({ companyId, ctx, folderName, companyName }: DocumentsTabProps) {
  const short = shortCompanyName(companyName);
  // A long name stops at about forty characters (ClipName) so the subtitle and the drop zone stay short.
  const vaultName = (
    <>
      <ClipName name={short} />
      {short.endsWith("s") ? "’" : "’s"} vault
    </>
  );
  try {
    const [vault, requests, contacts, generated, envelopes] = await Promise.all([
      listVaultDocuments(ctx, { companyId, withCounts: false }),
      listRequestsForCompany(ctx, companyId),
      listRequestContacts(ctx, companyId),
      loadCompanyGenerated(ctx, companyId),
      loadIfPermitted(() => listEnvelopes(ctx, { companyId, status: "COMPLETED" })),
    ]);
    const rows = [...toVaultRows(vault.rows), ...toGeneratedRows(generated ?? [])];
    const inCategory = (category: string) => vault.rows.filter((doc) => doc.category === category).length;
    return (
      <div className="row">
        <div className="grow">
          <Card
            title="Documents"
            subtitle={<>{rows.length} in {vaultName} and generated documents</>}
            actions={<RequestDocumentsButton companyId={companyId} contacts={contacts} />}
          >
            <DocumentDropZone companyId={companyId} vaultName={vaultName} />
            <VaultDocumentsTable rows={rows} />
          </Card>
        </div>
        <div className="side-col">
          <RequestsCard companyId={companyId} requests={requests} />
          <SharePointFolderCard
            folderName={folderName}
            statements={inCategory("TREASURY")}
            corporateSecretarial={inCategory("CORPORATE_SECRETARIAL") + (generated?.length ?? 0)}
            signed={envelopes?.total ?? 0}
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
