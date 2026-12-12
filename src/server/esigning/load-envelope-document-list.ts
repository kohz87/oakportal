import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { getScopedDb } from "@/lib/db/scoped";

// A file of an envelope as the list shows it: a document's original (id is the envelope document id), or a finished file, which
// carries the id of its issued artifact. No stored file id is ever carried.
export interface ListedDocument {
  id: string;
  name: string;
  /** Why this person cannot open the document, or null when they can. */
  blocked: string | null;
  /** Set for a finished file of a completed envelope. */
  artifactId?: string;
}

// The documents of each envelope in one query, in the envelope's own order. fileNames are the raw names, for reading a title
// only; the items carry masked names. Stored files are always openable; vault and generated documents need their own read access.
export async function loadEnvelopeDocumentList(
  scoped: ReturnType<typeof getScopedDb>,
  envelopeIds: readonly string[],
  access: { vault: boolean; generation: boolean },
): Promise<Map<string, { fileNames: string[]; items: ListedDocument[] }>> {
  const result = new Map<
    string,
    { fileNames: string[]; items: ListedDocument[] }
  >();
  if (envelopeIds.length === 0) return result;
  const rows = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId: { in: [...envelopeIds] } },
    orderBy: [{ envelopeId: "asc" }, { sortOrder: "asc" }],
    select: {
      id: true,
      envelopeId: true,
      fileName: true,
      storedFileId: true,
      vaultDocumentId: true,
      generatedDocumentId: true,
    },
  });
  for (const row of rows) {
    const entry = result.get(row.envelopeId) ?? { fileNames: [], items: [] };
    entry.fileNames.push(row.fileName);
    // The same order as get-envelope-document-file: a stored file is always open; then vault, then generated, each needing its access.
    const blocked = row.storedFileId
      ? null
      : row.vaultDocumentId && !access.vault
        ? "Needs access to the vault"
        : row.generatedDocumentId && !access.generation
          ? "Needs access to document generation"
          : null;
    entry.items.push({ id: row.id, name: maskIdText(row.fileName), blocked });
    result.set(row.envelopeId, entry);
  }
  return result;
}
