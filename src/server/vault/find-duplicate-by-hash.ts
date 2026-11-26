import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DuplicateOrigin } from "./vault-types";

// The oldest live document with the same file bytes (SHA-256) filed under the same company, or null. A file with no
// company only matches other files with no company, so a copy in another client's folder is never flagged.
export async function findDuplicateByHash(ctx: Ctx, fileHash: string, companyId: string | null): Promise<DuplicateOrigin | null> {
  const found = await getScopedDb(ctx).processingDocument.findFirst({
    where: { fileHash, document: { is: { deletedAt: null, companyId } } },
    orderBy: { createdAt: "asc" },
    select: { id: true, documentId: true },
  });
  return found ? { documentId: found.documentId, processingDocumentId: found.id } : null;
}
