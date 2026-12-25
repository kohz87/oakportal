import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadPdfHashes } from "./load-pdf-hashes";

export interface CurrentSigning {
  envelopeId: string;
  /** Null only for an old envelope that did not record the day. */
  completedAt: Date | null;
  currentArtifactVersion: number | null;
}

// The newest completed envelope that signed the text each document has now; a document without one is left out. An envelope the document joined after its
// last unlock counts. One it joined earlier counts only when it was completed after the unlock with the very PDF the document has now, by its fingerprint: the
// document was corrected while the envelope was still a draft. Any other signing is of an older text. Reads only; the caller has checked permission.
export async function loadCurrentSignings(ctx: Ctx, docs: readonly { id: string; unfinalizedAt: Date | null }[]): Promise<Map<string, CurrentSigning>> {
  const newest = new Map<string, CurrentSigning>();
  if (docs.length === 0) return newest;
  // The scoped client does not load relations, so the envelopes and the files are matched here.
  const db = getScopedDb(ctx);
  const added = await db.esigningEnvelopeDocument.findMany({
    where: { generatedDocumentId: { in: docs.map((doc) => doc.id) }, envelope: { status: "COMPLETED", deletedAt: null } },
    select: { generatedDocumentId: true, createdAt: true, envelopeId: true, originalHash: true },
  });
  if (added.length === 0) return newest;
  const envelopes = await db.esigningEnvelope.findMany({
    where: { id: { in: [...new Set(added.map((row) => row.envelopeId))] }, status: "COMPLETED", deletedAt: null },
    select: { id: true, completedAt: true, currentArtifactVersion: true },
  });
  const envelopeById = new Map(envelopes.map((envelope) => [envelope.id, envelope] as const));
  const unlockedAt = new Map(docs.map((doc) => [doc.id, doc.unfinalizedAt] as const));
  const rows = added.flatMap((row) => {
    const envelope = envelopeById.get(row.envelopeId);
    const documentId = row.generatedDocumentId;
    if (!envelope || !documentId) return [];
    const unlock = unlockedAt.get(documentId) ?? null;
    const byDay = !unlock || row.createdAt > unlock;
    if (!byDay && !(envelope.completedAt && envelope.completedAt > unlock)) return [];
    return [{ documentId, envelope, byDay, hash: row.originalHash }];
  });
  const doubtful = [...new Set(rows.flatMap((row) => (row.byDay ? [] : [row.documentId])))];
  const hashNow = doubtful.length > 0 ? await loadPdfHashes(ctx, doubtful) : new Map<string, string>();
  for (const { documentId, envelope, byDay, hash } of rows) {
    if (!byDay && hashNow.get(documentId) !== hash) continue;
    const best = newest.get(documentId);
    const [day, bestDay] = [envelope.completedAt?.getTime() ?? 0, best?.completedAt?.getTime() ?? 0];
    if (best && (day < bestDay || (day === bestDay && envelope.id < best.envelopeId))) continue;
    newest.set(documentId, { envelopeId: envelope.id, completedAt: envelope.completedAt, currentArtifactVersion: envelope.currentArtifactVersion });
  }
  return newest;
}
