import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { collectGeneratedAssets } from "@/server/migration-import/template-files/collect-generated-assets";
import { isGeneratedAssetKey } from "@/server/migration-import/template-files/is-generated-asset-key";
import { lockGeneratedDocument } from "./lock-generated-document";

export interface DocumentFiles {
  // Stored files the document or any of its versions names.
  fileIds: string[];
  // Storage keys in the document's own folder: the Word file it was imported with from Oakcloud.
  assetKeys: string[];
}

// Every file that belongs to a document, read in the transaction that removes it for good. Locks the document, so no version is added
// between the two.
export async function listDocumentFiles(tx: ScopedTx, ctx: Ctx, documentId: string): Promise<DocumentFiles> {
  await lockGeneratedDocument(tx, ctx.workspaceId, documentId);
  const files = { docxFileId: true, pdfFileId: true } as const;
  const doc = await tx.generatedDocument.findFirst({ where: { id: documentId }, select: { ...files, metadata: true } });
  const versions = await tx.generatedDocumentVersion.findMany({ where: { documentId }, select: files });
  const rows = doc ? [doc, ...versions] : versions;
  return {
    fileIds: [...new Set(rows.flatMap((row) => [row.docxFileId, row.pdfFileId]).filter((id) => id !== null))],
    assetKeys: collectGeneratedAssets(documentId, doc?.metadata).flatMap((asset) => (isGeneratedAssetKey(ctx.workspaceId, documentId, asset.storageKey) ? [asset.storageKey] : [])),
  };
}
