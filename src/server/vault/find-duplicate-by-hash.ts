import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DuplicateOrigin } from "./vault-types";

// The oldest live document with the same file bytes (SHA-256), or null.
export async function findDuplicateByHash(ctx: Ctx, fileHash: string): Promise<DuplicateOrigin | null> {
  const found = await getScopedDb(ctx).processingDocument.findFirst({
    where: { fileHash, document: { is: { deletedAt: null } } },
    orderBy: { createdAt: "asc" },
    select: { id: true, documentId: true },
  });
  return found ? { documentId: found.documentId, processingDocumentId: found.id } : null;
}
