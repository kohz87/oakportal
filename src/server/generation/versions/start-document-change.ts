import type { GeneratedDocument } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { NotFoundError } from "@/lib/errors";
import { assertNotOutForSigning } from "../assert-not-out-for-signing";
import { isImportedWordDocument } from "../is-imported-word-document";
import { findNewestVersionNumber } from "./find-newest-version-number";
import { keepDocumentVersion } from "./keep-document-version";
import { lockGeneratedDocument } from "./lock-generated-document";

// The first step of every write that changes what a document says: locks it, refuses one that is out for signing, and, when it is from before
// history began, keeps the text about to be replaced. Returns the document as it is now. Finish with keepDocumentVersion.
export async function startDocumentChange(tx: ScopedTx, ctx: Ctx, documentId: string): Promise<GeneratedDocument> {
  await lockGeneratedDocument(tx, ctx.workspaceId, documentId);
  const doc = await tx.generatedDocument.findFirst({ where: { id: documentId, deletedAt: null } });
  if (!doc) throw new NotFoundError("Document not found.");
  await assertNotOutForSigning(ctx, documentId, { before: "changing it", client: tx });
  // A draft that was started but never made has nothing to keep.
  const hasText = doc.content !== "" || doc.docxFileId !== null || doc.pdfFileId !== null || isImportedWordDocument(doc);
  if (hasText && (await findNewestVersionNumber(tx, documentId)) === 0) await keepDocumentVersion(tx, ctx, { documentId, reason: "before_history" });
  return doc;
}
