import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { assertDraftDocument } from "../assert-draft-document";
import { batchItemRefSchema, startGenerationBatchSchema } from "../schemas";
import { prepareBatch } from "../setup/prepare-batch";
import type { SetupProblem } from "../setup/tell-problem";
import { assertOwnBatch } from "../signing/assert-own-batch";
import { writeRecordChangeAudits } from "../sources/write-record-change-audits";

// Puts one document of a batch that is not made yet on its template as it is now, because the text the batch was started with can't be printed (newer-template-helps.ts). answers: what its page has for this
// company, so that every answer and everybody picked stays; without them, for an automation or the letter of an agreement, the shared values the batch was started with are all there is, but for values: what an automation answers to the questions of the newer text, for this document. Refused like a new batch when the text as it is now can't be made either.
export async function renewBatchItem(ctx: Ctx, input: { batchId: string; itemId: string; answers?: unknown }, options: { claim?: StepClaim; values?: Record<string, string> } = {}): Promise<void> {
  await requirePermission(ctx, "generation", "update");
  assertPersonOrAgentAct(ctx, "generate_document", "Agents cannot change vault documents directly.");
  const { batchId, itemId } = parseOrThrow(batchItemRefSchema, input);
  if (input.answers !== undefined) await assertOwnBatch(ctx, batchId);
  const db = getScopedDb(ctx);
  const [item, batch] = await Promise.all([
    db.documentGenerationBatchItem.findFirst({ where: { id: itemId, batchId }, select: { templateId: true, templateVersion: true, configuration: true, generatedDocumentId: true } }),
    db.documentGenerationBatch.findFirst({ where: { id: batchId, deletedAt: null }, select: { masterFieldValues: true } }),
  ]);
  const document = item && (await db.generatedDocument.findFirst({ where: { id: item.generatedDocumentId, deletedAt: null } }));
  if (!item || !batch || !document?.companyId) throw new NotFoundError("This document is no longer available.");
  assertDraftDocument(document);
  const given = parseOrThrow(startGenerationBatchSchema, { templateIds: [item.templateId], ...(isRecord(input.answers) ? input.answers : {}), masterValues: batch.masterFieldValues, companyIds: [document.companyId], ...(options.values ? { own: { [document.companyId]: { [item.templateId]: { masterValues: options.values } } } } : {}) });
  // The page brings the other documents of the company too, because a question may be asked in several: what stops one of those is no matter of this one.
  const problems: SetupProblem[] = [];
  const all = await prepareBatch(ctx, given, input.answers === undefined ? undefined : (problem) => void problems.push(problem));
  const stops = problems.filter((one) => !one.gone && (one.templateId ?? item.templateId) === item.templateId);
  if (stops.length > 0) throw new ValidationError([...new Set(stops.map(({ message }) => message))].join(" "));
  const documents = all.documents.filter(({ template }) => template.id === item.templateId);
  const planned = documents[0];
  if (!planned) throw new ValidationError("This document can't be made from its template any more. Start a new batch.");
  await db.$transaction(async (tx) => {
    if (options.claim) await holdStepClaim(tx, options.claim);
    const moved = await tx.documentGenerationBatchItem.updateMany({
      where: { id: itemId, batchId, templateVersion: item.templateVersion, status: { notIn: ["GENERATED", "GENERATING"] } },
      data: { templateVersion: planned.template.version, configuration: toInputJson(planned.configuration), status: "NOT_STARTED" },
    });
    if (moved.count !== 1) throw new ConflictError("This document was made or changed meanwhile. Look at it in Generated documents.");
    await tx.generatedDocument.updateMany({ where: { id: document.id }, data: { templateVersion: planned.template.version } });
    await writeRecordChangeAudits(tx, ctx, { batchId, documents });
    await writeAudit(tx, ctx, { action: "GENERATION_TEMPLATE_RENEWED", resource: "generation", resourceId: document.id, summary: "Took " + planned.template.name + " as it is now for " + document.title, before: { version: item.templateVersion }, after: { version: planned.template.version } });
  });
}
