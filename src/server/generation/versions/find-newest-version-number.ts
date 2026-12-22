import type { ScopedTx } from "@/lib/db/scoped-types";

// The number of a document's newest kept version, which is the document as it stands; 0 when none is kept yet.
export async function findNewestVersionNumber(tx: ScopedTx, documentId: string): Promise<number> {
  const newest = await tx.generatedDocumentVersion.findFirst({ where: { documentId }, orderBy: { number: "desc" }, select: { number: true } });
  return newest?.number ?? 0;
}
