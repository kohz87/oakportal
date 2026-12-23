import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sameJson } from "@/lib/live-doc/same-json";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatchSchema } from "../schemas";
import { prepareBatch } from "../setup/prepare-batch";
import type { StartedBatchItem } from "../start-generation-batch";

// A batch this person started before, beside what they ask for now. items: its documents, when it was started with the very same documents and answers; else null. setAside:
// it gave way to another one. Null when there is no such batch.
export async function readStartedBatch(ctx: Ctx, batchId: string, input: unknown): Promise<{ items: StartedBatchItem[] | null; setAside: boolean } | null> {
  const db = getScopedDb(ctx);
  const batch = await db.documentGenerationBatch.findFirst({ where: { id: batchId, createdById: ctx.userId ?? "" }, select: { deletedAt: true, masterFieldValues: true } });
  if (!batch) return null;
  if (batch.deletedAt) return { items: null, setAside: true };
  await requirePermission(ctx, "generation", "create");
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const args = parseOrThrow(startGenerationBatchSchema, input);
  const [{ documents }, rows] = await Promise.all([
    prepareBatch(ctx, args),
    db.documentGenerationBatchItem.findMany({ where: { batchId }, orderBy: { displayOrder: "asc" }, select: { id: true, templateId: true, templateVersion: true, configuration: true, generatedDocumentId: true } }),
  ]);
  const drafts = await db.generatedDocument.findMany({ where: { id: { in: rows.map((row) => row.generatedDocumentId) } }, select: { id: true, title: true, companyId: true } });
  const draftOf = (at: number) => drafts.find(({ id }) => id === rows[at]!.generatedDocumentId);
  const same =
    sameJson(batch.masterFieldValues, args.masterValues) &&
    rows.length === documents.length &&
    documents.every((one, at) => {
      const row = rows[at]!;
      return row.templateId === one.template.id && row.templateVersion === one.template.version && draftOf(at)?.companyId === one.company.id && sameJson(row.configuration, JSON.parse(JSON.stringify(one.configuration)));
    });
  if (!same) return { items: null, setAside: false };
  return {
    setAside: false,
    items: documents.map(({ template, company }, at) => ({ itemId: rows[at]!.id, documentId: rows[at]!.generatedDocumentId, title: draftOf(at)!.title, templateId: template.id, companyId: company.id, companyName: company.name, templateName: template.name })),
  };
}
