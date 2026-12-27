import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isMailOff } from "@/lib/mail/is-mail-off";
import { DEFAULT_CLIENTS_FOLDER } from "@/lib/graph/graph-constants";
import { linkedFolderLabel } from "@/lib/sharepoint/linked-folder-label";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getEsigningCcEmails } from "@/lib/workspace/get-esigning-cc-emails";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { senderPersonOf } from "@/server/esigning/mail/sender-person-of";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { loadCompanyChoices } from "../../../../_shared/load-company-choices";
import type { DocumentPickers } from "../_lib/picker-types";

// What the wizard starts with: the companies the step 1 picker offers, the always-CC addresses and whether they may be changed, the linked
// SharePoint folders, whether the person using it can be mailed a completion copy, and whether they may save signers to Contacts, link a
// SharePoint folder or pin signers. The company list is only the first few (typing finds any other). The documents to add are not loaded here:
// the step 1 lists read them page by page.
export async function loadDocumentPickers(ctx: Ctx): Promise<DocumentPickers> {
  const [choices, sharePoint, members] = await Promise.all([
    loadCompanyChoices(ctx),
    loadSharePointConnector(ctx),
    listWorkspaceMembers(ctx),
  ]);
  const companies = (choices ?? []).map((company) => ({ id: company.value, name: company.label }));
  const links = sharePoint === null ? [] : await getScopedDb(ctx).companySharePointFolder.findMany({
    // A link in an older library is not used when filing (plan-signed-copy-filings), so it is not shown as the destination.
    where: { connectorId: sharePoint.id, ...(sharePoint.values.driveId ? { driveId: sharePoint.values.driveId } : {}) },
    select: { companyId: true, folderName: true, folderWebUrl: true } });
  const linkedFolders = Object.fromEntries(
    links.map((link) => [link.companyId, linkedFolderLabel({ name: link.folderName, webUrl: link.folderWebUrl }, sharePoint?.values.clientsFolder ?? DEFAULT_CLIENTS_FOLDER)]),
  );
  const [canSaveContact, canUpdateContact, canLinkFolder, canCreateEnvelope, canReadContacts, canSetAlwaysCc, canSetUpConnectors] = await Promise.all([
    hasPermission(ctx, "contacts", "create"),
    hasPermission(ctx, "contacts", "update"),
    hasPermission(ctx, "companies", "update"),
    hasPermission(ctx, "esigning", "create"),
    hasPermission(ctx, "contacts", "read"),
    hasPermission(ctx, "workspace", "update"),
    hasPermission(ctx, "connectors", "update"),
  ]);
  const aiInUse = await findConnectorInUse(ctx, "AI");
  const me = members.find((member) => member.id === ctx.userId);
  return {
    me: me ? { name: me.name, email: me.email } : null,
    canSetAlwaysCc,
    canSaveContact,
    canUpdateContact,
    canReadContacts,
    canLinkOfficer: canSaveContact && canLinkFolder,
    canLinkFolder,
    canPinSigners: canCreateEnvelope && canReadContacts,
    companies,
    alwaysCc: await getEsigningCcEmails(ctx.workspaceId),
    sharePointOn: sharePoint !== null,
    aiOn: aiInUse.connector !== null,
    aiNeedsDefault: aiInUse.needsDefault,
    canSetUpConnectors,
    // Whoever is in the wizard is who will send, as the review step also takes it.
    senderMailed: senderPersonOf(me) !== null,
    mailOff: await isMailOff(ctx),
    linksOn: publicBaseUrl() !== undefined,
    linkedFolders,
  };
}
