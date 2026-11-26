import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Processing records of the given documents, keyed by document id.
export async function loadProcessingRows(ctx: Ctx, documentIds: string[]) {
  const rows = new Map<string, { id: string; pipelineStatus: string; duplicateStatus: string; pageCount: number | null }>();
  if (documentIds.length === 0) return rows;
  const found = await getScopedDb(ctx).processingDocument.findMany({
    where: { documentId: { in: documentIds } },
    select: { id: true, documentId: true, pipelineStatus: true, duplicateStatus: true, pageCount: true },
  });
  for (const row of found) rows.set(row.documentId, row);
  return rows;
}
