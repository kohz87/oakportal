import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { discardOrphanVaultDocument } from "@/server/vault/discard-orphan-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { planGeneratedDocumentFiling } from "@/server/sharepoint/filing/plan-generated-document-filing";
import { assertCanFinalise } from "./assert-can-finalise";
import { loadLiveDocument } from "./load-live-document";
import { lockFinalisedDocument } from "./lock-finalised-document";
import { documentRefSchema } from "./schemas";
import { assertPersonWrite } from "@/server/vault/assert-person-write";

// confirmed: what is open in the document that this person was shown and means so (assert-needs-confirmed.ts).
const finaliseSchema = documentRefSchema.extend({ confirmed: z.array(z.string().max(500)).max(200).default([]) });

export interface FinaliseOptions {
  /** False when the document is finalised only to be sent for signing: its signed copy is filed at completion, so the unsigned PDF is not queued. Default true. */
  queueSharePointFiling?: boolean;
  /** The document somebody looked at, by its revision and name (a new name makes no revision): another one is refused. */
  seen?: { revision: number; title: string };
}

// Locks the document and files a copy of its PDF in the company's vault (source GENERATED), and queues its filing in SharePoint when that is on
// (unless the caller says it is finalised only to go for signing).
export async function finaliseGeneratedDocument(ctx: Ctx, input: unknown, options: FinaliseOptions = {}) {
  const { documentId, confirmed } = parseOrThrow(finaliseSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const userId = ctx.userId;
  if (!userId) throw new PermissionError("Sign in to finalise a document.");
  const doc = await loadLiveDocument(ctx, documentId);
  if (options.seen && (doc.revision !== options.seen.revision || doc.title !== options.seen.title)) throw new ConflictError(doc.title + " was changed just now. Read it again before it is finalised.");
  const { pdfFileId, open } = await assertCanFinalise(ctx, doc, confirmed);
  const { bytes } = await readStoredFile(ctx, pdfFileId);
  const vault = await uploadVaultDocument(ctx, {
    file: { name: sanitizeFileName(doc.title) + ".pdf", type: "application/pdf", bytes },
    companyId: doc.companyId,
    source: "GENERATED",
  });
  const metadata = doc.metadata && typeof doc.metadata === "object" ? (doc.metadata as Record<string, unknown>) : {};
  const now = new Date();
  const filing = options.queueSharePointFiling === false ? null : await planGeneratedDocumentFiling(
    ctx,
    { id: doc.id, revision: doc.revision, companyId: doc.companyId, title: doc.title, pdfFileId, routeSnapshot: doc.sharePointRelativeFolderPathSnapshot, templateId: doc.templateId, templateVersion: doc.templateVersion },
    bytes,
    now,
  );
  try {
    await lockFinalisedDocument(ctx, { documentId, revision: doc.revision, userId, now, title: doc.title, metadata, vaultDocumentId: vault.documentId, pdf: bytes, filing, open });
  } catch (err) {
    // The lock did not take (someone else changed the document), so the copy just filed must not stay in the vault.
    await discardOrphanVaultDocument(ctx, vault.documentId, "Finalise did not complete");
    throw err;
  }
  return { documentId, vaultDocumentId: vault.documentId };
}
