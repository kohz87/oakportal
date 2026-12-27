import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadRenewals } from "@/server/generation/versions/load-renewals";

// Which text of their templates the documents a step prepared were made from, in words, when it is a newer one than the step began with; by the first document of the step, which is all a step keeps. The caller checks permissions.
export async function loadPreparedFrom(ctx: Ctx, documentIds: readonly string[]): Promise<Map<string, string>> {
  if (documentIds.length === 0) return new Map();
  const db = getScopedDb(ctx);
  const first = await db.documentGenerationBatchItem.findMany({ where: { generatedDocumentId: { in: [...documentIds] } }, select: { batchId: true, generatedDocumentId: true } });
  const all = await db.documentGenerationBatchItem.findMany({ where: { batchId: { in: first.map(({ batchId }) => batchId) } }, orderBy: { displayOrder: "asc" }, select: { batchId: true, generatedDocumentId: true } });
  const renewals = await loadRenewals(ctx, all.map(({ generatedDocumentId }) => generatedDocumentId));
  if (renewals.size === 0) return new Map();
  const titles = new Map((await db.generatedDocument.findMany({ where: { id: { in: [...renewals.keys()] } }, select: { id: true, title: true } })).map(({ id, title }) => [id, title]));
  return new Map(
    first.flatMap(({ batchId, generatedDocumentId }) => {
      const mine = all.filter((one) => one.batchId === batchId);
      const told = mine.flatMap((one) => {
        const text = renewals.get(one.generatedDocumentId)?.at(-1)?.text;
        return text ? [(mine.length > 1 ? (titles.get(one.generatedDocumentId) ?? "") + ": " : "") + text] : [];
      });
      return told.length > 0 ? [[generatedDocumentId, told.join(". ")] as const] : [];
    }),
  );
}
