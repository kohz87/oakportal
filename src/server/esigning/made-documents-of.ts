import type { ScopedTx } from "@/lib/db/scoped-types";

// The made documents among what goes in an envelope: by their own id, or by their PDF in the vault, which is the same document.
export async function madeDocumentsOf(db: Pick<ScopedTx, "generatedDocument">, sources: readonly { generatedDocumentId?: string | null; vaultDocumentId?: string | null }[]): Promise<string[]> {
  const found = await Promise.all(
    sources.map(async ({ generatedDocumentId, vaultDocumentId }) =>
      generatedDocumentId ? [generatedDocumentId] : vaultDocumentId ? (await db.generatedDocument.findMany({ where: { deletedAt: null, metadata: { path: ["vaultDocumentId"], equals: vaultDocumentId } }, select: { id: true } })).map(({ id }) => id) : [],
    ),
  );
  return [...new Set(found.flat())].sort();
}
