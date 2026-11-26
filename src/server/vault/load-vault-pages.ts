import type { VaultDb } from "./vault-db";

export async function loadVaultPages(db: VaultDb, processingDocumentId: string) {
  return db.documentPage.findMany({
    where: { processingDocumentId },
    orderBy: { pageNumber: "asc" },
    select: { id: true, pageNumber: true, widthPx: true, heightPx: true, rotationDeg: true, text: true },
  });
}
