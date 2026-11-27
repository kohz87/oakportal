import { NotFoundError } from "@/lib/errors";
import type { VaultDb } from "../vault-db";

// The vault document a financial service works on. Deleted documents are not found.
export async function loadLiveDocument(db: VaultDb, documentId: string) {
  const document = await db.document.findFirst({
    where: { id: documentId, deletedAt: null },
    select: { id: true, companyId: true, fileName: true, subCategory: true },
  });
  if (!document) throw new NotFoundError("Document not found.");
  return document;
}
