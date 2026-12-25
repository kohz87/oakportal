import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The fingerprint (SHA-256) of the PDF each of these generated documents has now, by document id. One without a stored PDF is left out.
export async function loadPdfHashes(ctx: Ctx, documentIds: string[]): Promise<Map<string, string>> {
  const db = getScopedDb(ctx);
  const docs = await db.generatedDocument.findMany({ where: { id: { in: documentIds }, pdfFileId: { not: null } }, select: { id: true, pdfFileId: true } });
  const files = await db.storedFile.findMany({ where: { id: { in: docs.flatMap((doc) => doc.pdfFileId ?? []) } }, select: { id: true, sha256: true } });
  const hashByFile = new Map(files.map((file) => [file.id, file.sha256] as const));
  return new Map(docs.flatMap((doc) => {
    const hash = hashByFile.get(doc.pdfFileId ?? "");
    return hash ? [[doc.id, hash] as const] : [];
  }));
}
