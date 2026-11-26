import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// A generated document that has not been deleted, in the caller's workspace.
export async function loadLiveDocument(ctx: Ctx, documentId: string) {
  const document = await getScopedDb(ctx).generatedDocument.findFirst({ where: { id: documentId, deletedAt: null } });
  if (!document) throw new NotFoundError("Document not found.");
  return document;
}

