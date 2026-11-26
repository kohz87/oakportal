import { Card, EmptyState } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listRequestContacts } from "@/server/requests/list-request-contacts";
import { listRequestsForCompany } from "@/server/requests/list-requests-for-company";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadCompanyGenerated } from "./documents/load-company-generated";
import { DocumentDropZone } from "./documents/DocumentDropZone";
import { GeneratedDocumentsCard } from "./documents/GeneratedDocumentsCard";
import { RequestDocumentsButton } from "./documents/RequestDocumentsButton";
import { RequestsCard } from "./documents/RequestsCard";
import { toVaultRows } from "./documents/to-vault-rows";
import { VaultDocumentsTable } from "./documents/VaultDocumentsTable";

export interface DocumentsTabProps {
  companyId: string;
  ctx: Ctx;
}

// The company's Documents tab: the vault with its drop zone and request button, then open requests and generated documents.
export async function DocumentsTab({ companyId, ctx }: DocumentsTabProps) {
  try {
    const [vault, requests, contacts, generated] = await Promise.all([
      listVaultDocuments(ctx, { companyId }),
      listRequestsForCompany(ctx, companyId),
      listRequestContacts(ctx, companyId),
      loadCompanyGenerated(ctx, companyId),
    ]);
    const rows = toVaultRows(vault.rows);
    return (
      <div className="row">
        <div className="grow">
          <Card
            title="Documents"
            subtitle={vault.total + " in the vault for this client"}
            actions={<RequestDocumentsButton companyId={companyId} contacts={contacts} />}
          >
            <DocumentDropZone companyId={companyId} />
            <VaultDocumentsTable rows={rows} />
          </Card>
        </div>
        <div className="side-col">
          <RequestsCard companyId={companyId} requests={requests} />
          <GeneratedDocumentsCard rows={generated} />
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
