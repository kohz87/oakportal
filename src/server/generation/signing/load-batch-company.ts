import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { pickedDetailKeys } from "../sources/picked-detail-keys";
import { EnvelopeStop } from "./envelope-stop";

// One company's documents of a batch, in the order of the batch. All of them must be there and made (expected: the ones the page takes): an envelope
// is never made with one missing. leftOut: the ones it was told to leave. One that is in neither list was not shown to anybody, so nothing is made. madeRevision: the revision it had when it was made from what the page showed.
// changedByOther: whoever changed it last since it was made is somebody else.
// picked: the details in it of the people picked for a question.
export async function loadBatchCompany(ctx: Ctx, batchId: string, companyId: string, expected: readonly string[], leftOut: readonly string[] = []) {
  const db = getScopedDb(ctx);
  const all = await db.documentGenerationBatchItem.findMany({ where: { batchId, generatedDocument: { companyId } }, select: { status: true, generatedDocumentId: true, configuration: true, validationDiagnostics: true }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }] });
  const purged = expected.filter((id) => !all.some((item) => item.generatedDocumentId === id));
  if (purged.length > 0) throw new EnvelopeStop("purged", countNoun(purged.length, "document") + " of this company was deleted for good, or made anew in another tab, so no envelope was made.", purged);
  const untold = all.filter((item) => !expected.includes(item.generatedDocumentId) && !leftOut.includes(item.generatedDocumentId)).map((item) => item.generatedDocumentId);
  if (untold.length > 0) throw new EnvelopeStop("unfinished", "Not every document of this company was listed, so nothing was finalised and no envelope was made. Reload the page and try again.", untold);
  const items = all.filter((item) => expected.includes(item.generatedDocumentId));
  if (items.length === 0) throw new NotFoundError("These drafts were not found.");
  const ids = items.map((item) => item.generatedDocumentId);
  const [rows, versions, company] = await Promise.all([
    db.generatedDocument.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, templateId: true, title: true, status: true, revision: true, templateVersion: true, pdfFileId: true, signAnchors: true, content: true, contentJson: true, liveState: true, metadata: true } }),
    db.generatedDocumentVersion.findMany({ where: { documentId: { in: ids }, reason: { not: "finalised" } }, select: { documentId: true, revision: true, reason: true, savedById: true }, orderBy: { number: "desc" } }),
    db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } }),
  ]);
  if (!company) throw new NotFoundError("This company was not found.");
  const gone = ids.filter((id) => !rows.some((row) => row.id === id));
  if (gone.length > 0) throw new EnvelopeStop("gone", countNoun(gone.length, "document") + " of this company was deleted, so no envelope was made. It is in the recycle bin.", gone);
  const documents = items.map((item) => {
    const typedIds = isRecord(item.configuration) && isRecord(item.configuration.typedIds) ? (item.configuration.typedIds as Record<string, string>) : {};
    const own = versions.filter((one) => one.documentId === item.generatedDocumentId);
    const changedByOther = own.length > 0 && own[0]!.reason !== "made" && own[0]!.savedById !== ctx.userId;
    return { ...rows.find((row) => row.id === item.generatedDocumentId)!, configuration: item.configuration, typedIds, picked: pickedDetailKeys(item.configuration), diagnostics: item.validationDiagnostics, made: item.status === "GENERATED", changedByOther, madeRevision: own.find(({ reason }) => reason === "made")?.revision ?? null };
  });
  const unmade = documents.filter(({ made }) => !made);
  if (unmade.length > 0) throw new EnvelopeStop("unfinished", "Not every document of this company could be made, so no envelope was made.", unmade.map(({ id }) => id));
  return { companyName: company.name, documents };
}

export type BatchDocument = Awaited<ReturnType<typeof loadBatchCompany>>["documents"][number];
