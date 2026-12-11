import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// Signed dates for a whole list of generated documents, without a query per document. Must match findSignedAt (and findSignedEnvelope):
// a completed envelope that took the document after its last unlock gives its completion date; otherwise the document's
// own signedAt counts when it is after the last unlock. Documents with neither are left out of the map.
export async function loadSignedDates(
  ctx: Ctx,
  docs: readonly { id: string; signedAt: Date | null; unfinalizedAt: Date | null }[],
): Promise<Map<string, Date>> {
  const signed = new Map<string, Date>();
  if (docs.length === 0) return signed;
  if (!(await hasPermission(ctx, "esigning", "read"))) return signed;
  // Two queries: the scoped client does not load relations, so the envelope rows are matched to their envelopes here.
  const db = getScopedDb(ctx);
  let completions = new Map<string, Date | null>();
  const added = await db.esigningEnvelopeDocument.findMany({
    where: { generatedDocumentId: { in: docs.map((d) => d.id) } },
    select: { generatedDocumentId: true, createdAt: true, envelopeId: true },
  });
  if (added.length) {
    const envelopes = await db.esigningEnvelope.findMany({
      where: { id: { in: added.map((row) => row.envelopeId) }, status: "COMPLETED", completedAt: { not: null }, deletedAt: null },
      select: { id: true, completedAt: true },
    });
    completions = new Map(envelopes.map((envelope) => [envelope.id, envelope.completedAt]));
  }
  for (const doc of docs) {
    let latest: Date | null = null;
    for (const row of added) {
      if (row.generatedDocumentId !== doc.id) continue;
      if (doc.unfinalizedAt && !(row.createdAt > doc.unfinalizedAt)) continue;
      const completedAt = completions.get(row.envelopeId);
      if (completedAt && (!latest || completedAt > latest)) latest = completedAt;
    }
    if (!latest && doc.signedAt && (!doc.unfinalizedAt || doc.signedAt > doc.unfinalizedAt)) latest = doc.signedAt;
    if (latest) signed.set(doc.id, latest);
  }
  return signed;
}
