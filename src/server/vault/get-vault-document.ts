import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { loadCompanyNames } from "./load-company-names";
import { loadVaultContacts } from "./load-vault-contacts";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { loadVaultDuplicates } from "./load-vault-duplicates";
import { loadVaultHistory } from "./load-vault-history";
import { loadVaultLinks } from "./load-vault-links";
import { loadVaultPages } from "./load-vault-pages";
import { loadVaultTags } from "./load-vault-tags";

// One vault document with everything its screen shows: pages, tags, links, contacts, duplicates and history.
// Deleted documents can still be opened (to restore them). ID numbers in the page text and in the extracted data are masked
// here (S••••567A); the stored text is never changed.
export async function getVaultDocument(ctx: Ctx, documentId: string) {
  await requirePermission(ctx, "vault", "read");
  const db = getScopedDb(ctx);
  const { document, processing } = await loadVaultDocumentRow(db, documentId, { includeDeleted: true });
  const [pages, tags, links, contacts, duplicates, history, companies, file] = await Promise.all([
    loadVaultPages(db, processing.id),
    loadVaultTags(db, processing.id),
    loadVaultLinks(db, processing.id),
    loadVaultContacts(db, document.id),
    loadVaultDuplicates(db, processing),
    loadVaultHistory(ctx, db, processing.id),
    loadCompanyNames(ctx, document.companyId ? [document.companyId] : []),
    db.storedFile.findFirst({ where: { id: document.fileId }, select: { id: true, mimeType: true, sizeBytes: true } }),
  ]);
  return {
    document: { ...document, extractedData: maskIdJson(document.extractedData) },
    processing: { ...processing, lastError: maskIdJson(processing.lastError) },
    companyName: document.companyId ? (companies.get(document.companyId) ?? null) : null,
    file,
    pages: pages.map((page) => ({ ...page, text: page.text === null ? null : maskIdText(page.text) })),
    tags,
    links,
    contacts,
    duplicates,
    history,
  };
}
