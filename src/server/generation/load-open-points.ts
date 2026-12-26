import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { OpenPoints } from "@/lib/live-doc/open-points";
import { whatStopsFinalising } from "./what-stops-finalising";
import { openPointsOf } from "./open-points-of";

// What is open in each of these documents, by id, as they are stored now, with what stops them from being finalised whatever is filled in (stops). The caller checks permissions.
export async function loadOpenPoints(ctx: Ctx, documentIds: readonly string[]): Promise<Map<string, OpenPoints>> {
  if (documentIds.length === 0) return new Map();
  const db = getScopedDb(ctx);
  const [documents, items] = await Promise.all([
    db.generatedDocument.findMany({ where: { id: { in: [...documentIds] }, deletedAt: null }, select: { id: true, title: true, status: true, templateId: true, content: true, contentJson: true, liveState: true, metadata: true, docxFileId: true } }),
    db.documentGenerationBatchItem.findMany({ where: { generatedDocumentId: { in: [...documentIds] } }, orderBy: { createdAt: "desc" }, select: { generatedDocumentId: true, validationDiagnostics: true } }),
  ]);
  const open = new Map<string, OpenPoints>();
  for (const doc of documents) open.set(doc.id, { ...openPointsOf(doc, items.find((item) => item.generatedDocumentId === doc.id)?.validationDiagnostics), stops: await whatStopsFinalising(ctx, doc) });
  return open;
}
