import { hasIdNumberText } from "@/lib/crypto/id-number/has-id-number-text";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { escapeLike } from "@/lib/db/escape-like";
import type { getScopedDb } from "@/lib/db/scoped";

type ScopedDb = ReturnType<typeof getScopedDb>;

// Says why a search found an envelope whose shown title does not hold the text: the first matching document file name and recipient name, both masked for display only.
export async function loadEnvelopeMatchLines(
  scoped: ScopedDb,
  envelopes: readonly { id: string; title: string }[],
  q: string | null | undefined,
): Promise<Map<string, string>> {
  const lines = new Map<string, string>();
  if (!q) return lines;
  const needle = q.toLowerCase();
  const ids = envelopes.filter((envelope) => !envelope.title.toLowerCase().includes(needle)).map((envelope) => envelope.id);
  if (ids.length === 0) return lines;
  const like = { contains: escapeLike(q), mode: "insensitive" as const };
  const [documents, recipients] = await Promise.all([
    hasIdNumberText(q)
      ? Promise.resolve([])
      : scoped.esigningEnvelopeDocument.findMany({
          where: { envelopeId: { in: ids }, fileName: like },
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          select: { envelopeId: true, fileName: true },
        }),
    scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: { in: ids }, removedAt: null, name: like },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { envelopeId: true, name: true },
    }),
  ]);
  // Results arrive in sort order, so the first row per envelope is the first document and the first recipient.
  const firstDocument = new Map<string, string>();
  for (const doc of documents) if (!firstDocument.has(doc.envelopeId)) firstDocument.set(doc.envelopeId, "Matched document: " + maskIdText(doc.fileName));
  const firstRecipient = new Map<string, string>();
  for (const rec of recipients) if (!firstRecipient.has(rec.envelopeId)) firstRecipient.set(rec.envelopeId, "Matched recipient: " + maskIdText(rec.name));
  for (const envelopeId of ids) {
    const parts = [firstDocument.get(envelopeId), firstRecipient.get(envelopeId)].filter((part): part is string => Boolean(part));
    if (parts.length > 0) lines.set(envelopeId, parts.join(" · "));
  }
  return lines;
}
