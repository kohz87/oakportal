import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import type { UploadFile } from "@/lib/uploads/upload-file";
import { discardOrphanVaultDocument } from "@/server/vault/discard-orphan-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { completeStagesLinkedTo } from "@/server/tasks/stages/complete-stages-linked-to";
import { isRequestExpired } from "./is-request-expired";
import { itemIdSchema, uploaderNameSchema } from "./schemas";
import { REQUEST_RESOURCE } from "./request-resource";
import { settleRequestAfterReceipt } from "./settle-request-after-receipt";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";

export interface ClientUploadInput {
  itemId: string;
  uploaderName: string;
  file: UploadFile;
}

export interface ClientUploadResult {
  documentId: string;
  duplicateOfId: string | null;
}

// A client uploads a file for one checklist item through the secure link (a client-link ctx, so no permission check).
// The file goes to the company vault, then the item is marked received here (the only place that does it); if that
// fails the vault document is moved to the bin. Only items of the ctx's own request are reachable.
export async function clientUploadForItem(ctx: Ctx, input: ClientUploadInput): Promise<ClientUploadResult> {
  if (ctx.channel !== "client-link" || !ctx.linkId) throw new PermissionError("This link cannot upload files.");
  const requestId = ctx.linkId;
  const itemId = parseOrThrow(itemIdSchema, input.itemId);
  const uploaderName = parseOrThrow(uploaderNameSchema, input.uploaderName);
  const scoped = getScopedDb(ctx);
  const item = await scoped.documentRequestItem.findFirst({
    where: { id: itemId, requestId },
    select: { id: true, title: true, status: true },
  });
  if (!item) throw new NotFoundError("That item is not on this request.");
  if (item.status === "RECEIVED") throw new ConflictError("This item has already been received.");
  const request = await scoped.clientRequest.findFirst({
    where: { id: requestId },
    select: { companyId: true, status: true, sentAt: true, expiresAt: true },
  });
  if (!request || !request.sentAt || request.status === "REQUEST_CANCELLED" || request.status === "REQUEST_RESOLVED") {
    throw new ConflictError("This request is closed.");
  }
  if (isRequestExpired(request.expiresAt, new Date())) throw new ConflictError("This request link has expired.");
  const uploaded = await uploadVaultDocument(ctx, {
    file: input.file,
    companyId: request.companyId,
    source: "CLIENT_REQUEST",
    requestItemId: item.id,
  });
  try {
    await scoped.$transaction(async (tx) => {
      // Only an item still waiting can take the file, so a second upload racing this one loses.
      const marked = await tx.documentRequestItem.updateMany({
        where: { id: item.id, requestId, status: { not: "RECEIVED" } },
        data: {
          status: "RECEIVED",
          fulfilledDocumentId: uploaded.documentId,
          fulfilledByName: uploaderName,
          fulfilledAt: new Date(),
        },
      });
      if (marked.count === 0) throw new ConflictError("This item has already been received.");
      await settleRequestAfterReceipt(tx, requestId, null);
      await writeAudit(tx, ctx, {
        action: "DOCUMENT_REQUEST_ITEM_UPLOADED",
        resource: REQUEST_RESOURCE,
        resourceId: requestId,
        summary: "Client uploaded a file for \"" + item.title + "\"",
      });
    });
  } catch (err) {
    await discardOrphanVaultDocument(ctx, uploaded.documentId, "Upload could not be linked to its request item");
    throw err;
  }
  await completeStagesLinkedTo(ctx.workspaceId, "DOCUMENT_REQUEST", requestId, "Document request");
  return { documentId: uploaded.documentId, duplicateOfId: uploaded.duplicateOfId ?? null };
}
