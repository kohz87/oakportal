import { db } from "@/lib/db/client";

// The updatedAt a screen would have loaded for a document's financial reading (null when there is none).
export async function versionOf(documentId: string): Promise<string | null> {
  const row = await db.vaultFinancialExtraction.findFirst({ where: { documentId }, select: { updatedAt: true } });
  return row ? row.updatedAt.toISOString() : null;
}
