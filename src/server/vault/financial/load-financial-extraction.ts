import type { VaultDb } from "../vault-db";

// The reading of one document with its lines in position order, or null when nobody has read or typed it yet.
// Lines are read with their own query: the scoped client does not take relation includes.
export async function loadFinancialExtraction(db: VaultDb, documentId: string) {
  const row = await db.vaultFinancialExtraction.findFirst({ where: { documentId } });
  if (!row) return null;
  const lines = await db.vaultExtractionLine.findMany({
    where: { extractionId: row.id },
    orderBy: { position: "asc" },
  });
  return { ...row, lines };
}
