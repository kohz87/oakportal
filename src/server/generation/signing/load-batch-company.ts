import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { pickedDetailKeys } from "../sources/picked-detail-keys";
import { SendStop } from "./send-stop";

// One company's documents of a batch, in the order of the batch. All of them must be there and made (expected: the ones the page knows): an envelope
// never goes out with one missing. madeRevision: the revision it had when it was made from what the page showed.
// picked: the details in it of the people picked for a question.
export async function loadBatchCompany(ctx: Ctx, batchId: string, companyId: string, expected: readonly string[]) {
  const db = getScopedDb(ctx);
  const items = await db.documentGenerationBatchItem.findMany({ where: { batchId, generatedDocument: { companyId } }, select: { status: true, generatedDocumentId: true, configuration: true, validationDiagnostics: true }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }] });
  const purged = expected.filter((id) => !items.some((item) => item.generatedDocumentId === id));
  if (purged.length > 0) throw new SendStop("purged", countNoun(purged.length, "document") + " of this company was deleted for good, or made anew in another tab, so nothing was sent.", purged);
  if (items.length === 0) throw new NotFoundError("These drafts were not found.");
  const ids = items.map((item) => item.generatedDocumentId);
  const [rows, versions, company] = await Promise.all([
    db.generatedDocument.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, title: true, status: true, revision: true, templateVersion: true, pdfFileId: true, signAnchors: true, content: true, contentJson: true, liveState: true } }),
    db.generatedDocumentVersion.findMany({ where: { documentId: { in: ids }, reason: "made" }, select: { documentId: true, revision: true } }),
    db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } }),
  ]);
  if (!company) throw new NotFoundError("This company was not found.");
  const gone = ids.filter((id) => !rows.some((row) => row.id === id));
  if (gone.length > 0) throw new SendStop("gone", countNoun(gone.length, "document") + " of this company was deleted, so nothing was sent. It is in the recycle bin.", gone);
  const documents = items.map((item) => {
    const typedIds = isRecord(item.configuration) && isRecord(item.configuration.typedIds) ? (item.configuration.typedIds as Record<string, string>) : {};
    return { ...rows.find((row) => row.id === item.generatedDocumentId)!, typedIds, picked: pickedDetailKeys(item.configuration), diagnostics: item.validationDiagnostics, made: item.status === "GENERATED", madeRevision: versions.find((one) => one.documentId === item.generatedDocumentId)?.revision ?? null };
  });
  const unmade = documents.filter(({ made }) => !made);
  if (unmade.length > 0) throw new SendStop("unfinished", "Not every document of this company could be made, so nothing was sent.", unmade.map(({ id }) => id));
  return { companyName: company.name, documents };
}

export type BatchDocument = Awaited<ReturnType<typeof loadBatchCompany>>["documents"][number];
