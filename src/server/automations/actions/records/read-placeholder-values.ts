import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The distinct, non-blank values of one template placeholder across the documents generated for an envelope (their stored placeholder data).
// Empty when no generated document has that placeholder filled in.
export async function readPlaceholderValues(ctx: Ctx, envelopeId: string, key: string): Promise<string[]> {
  const scoped = getScopedDb(ctx);
  const documents = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId, generatedDocumentId: { not: null } },
    select: { generatedDocumentId: true },
  });
  const ids = documents.flatMap((row) => (row.generatedDocumentId ? [row.generatedDocumentId] : []));
  if (ids.length === 0) return [];
  const generated = await scoped.generatedDocument.findMany({ where: { id: { in: ids } }, select: { placeholderData: true } });
  const values: string[] = [];
  for (const row of generated) {
    const data = row.placeholderData;
    if (!data || typeof data !== "object" || Array.isArray(data)) continue;
    const value = (data as Record<string, unknown>)[key];
    if (typeof value === "string" && value.trim() !== "") values.push(value.trim());
  }
  return [...new Set(values)];
}
