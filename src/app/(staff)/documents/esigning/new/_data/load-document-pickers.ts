import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { hasPermission } from "@/lib/permissions/has-permission";
import { readableFileName } from "@/lib/labels/readable-file-name";
import { formatDate } from "@/lib/time/format";
import { getEsigningCcEmails } from "@/lib/workspace/get-esigning-cc-emails";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { senderPersonOf } from "@/server/esigning/mail/sender-person-of";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadCompanyChoices } from "../../../../_shared/load-company-choices";
import { generatedBlockedReason } from "../_lib/generated-blocked-reason";
import type { DocumentPickers } from "../_lib/picker-types";

// What the wizard starts with: the documents and companies the step 1 pickers offer, the always-CC addresses, whether the
// person using it can be mailed a completion copy, and whether they may save signers to Contacts, link a SharePoint folder or pin signers. The company list is only the first few (typing finds any other);
// the document lists are capped by their own services.
// Generated documents come with the company name only, so they are matched to a company by name (any live company, not
// only the ones in the picker list).
export async function loadDocumentPickers(ctx: Ctx): Promise<DocumentPickers> {
  const [choices, vault, generated, sharePoint, members] = await Promise.all([
    loadCompanyChoices(ctx),
    listVaultDocuments(ctx, { limit: 500, withCounts: false }),
    listGeneratedDocuments(ctx, {}),
    loadSharePointConnector(ctx),
    listWorkspaceMembers(ctx),
  ]);
  const companies = (choices ?? []).map((company) => ({ id: company.value, name: company.label }));
  const names = [...new Set(generated.flatMap((row) => (row.companyName ? [row.companyName] : [])))];
  const named = names.length === 0 ? [] : await getScopedDb(ctx).company.findMany({
    where: { name: { in: names }, deletedAt: null },
    select: { id: true, name: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  const idByName = new Map<string, string>();
  for (const company of named) if (!idByName.has(company.name)) idByName.set(company.name, company.id);
  const links = sharePoint === null ? [] : await getScopedDb(ctx).companySharePointFolder.findMany({
    // A link in an older library is not used when filing (plan-signed-copy-filings), so it is not shown as the destination.
    where: { connectorId: sharePoint.id, ...(sharePoint.values.driveId ? { driveId: sharePoint.values.driveId } : {}) },
    select: { companyId: true, folderName: true } });
  const linkedFolders = Object.fromEntries(links.map((link) => [link.companyId, link.folderName]));
  const [canSaveContact, canLinkFolder, canCreateEnvelope, canReadContacts] = await Promise.all([
    hasPermission(ctx, "contacts", "create"),
    hasPermission(ctx, "companies", "update"),
    hasPermission(ctx, "esigning", "create"),
    hasPermission(ctx, "contacts", "read"),
  ]);
  const me = members.find((member) => member.id === ctx.userId);
  return {
    me: me ? { name: me.name, email: me.email } : null,
    canSaveContact,
    canLinkOfficer: canSaveContact && canLinkFolder,
    canLinkFolder,
    canPinSigners: canCreateEnvelope && canReadContacts,
    companies,
    alwaysCc: await getEsigningCcEmails(ctx.workspaceId),
    sharePointOn: sharePoint !== null,
    // Whoever is in the wizard is who will send, as the review step also takes it.
    senderMailed: senderPersonOf(me) !== null,
    linkedFolders,
    vault: vault.rows.map((row) => ({
      id: row.id,
      // A file whose own name is only a code reads as category, company and date, so the envelope is not titled with a code.
      name: readableFileName({ fileName: row.fileName, originalFileName: maskIdText(row.originalFileName), category: row.category, companyName: row.companyName, createdAt: row.createdAt }),
      companyId: row.companyId,
      companyName: row.companyName,
      detail: [row.category ? humanizeEnum(row.category) : null, formatDate(row.createdAt)].filter(Boolean).join(" · "),
      blockedReason: null,
    })),
    generated: generated.map((row) => ({
      id: row.id,
      name: row.title,
      companyId: row.companyName ? (idByName.get(row.companyName) ?? null) : null,
      companyName: row.companyName || null,
      detail: humanizeEnum(row.status),
      blockedReason: generatedBlockedReason(row.status),
    })),
  };
}
