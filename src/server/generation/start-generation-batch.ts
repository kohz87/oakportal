import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError, ValidationError } from "@/lib/errors";
import { toInputJson } from "@/lib/db/to-input-json";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { claimWizardDraft, type SeenDraft } from "./drafts/claim-wizard-draft";
import { createdByFor } from "./created-by-for";
import { listBatchIdNumbers } from "./id-numbers/list-batch-id-numbers";
import { mayPrintFullIds } from "./id-numbers/may-print-full-ids";
import { writeIdNumberAudit } from "./id-numbers/write-id-number-audit";
import { writeRecordChangeAudits } from "./sources/write-record-change-audits";
import { prepareBatch } from "./setup/prepare-batch";
import { MAX_BATCH_ITEMS, startGenerationBatchSchema } from "./schemas";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";

export interface StartedBatchItem {
  itemId: string;
  documentId: string;
  title: string;
  templateId: string;
  companyId: string;
  companyName: string;
  templateName: string;
}

// Starts a batch: one draft document and one batch item per company and template. Nothing is rendered yet.
// An automation step passes its own batch id (so a repeat makes nothing) and its claim (so a step no longer held writes nothing). draft: the saved draft it is started from, which goes in the same transaction.
export async function startGenerationBatch(ctx: Ctx, input: unknown, options: { batchId?: string; claim?: StepClaim; draft?: SeenDraft } = {}) {
  const args = parseOrThrow(startGenerationBatchSchema, input);
  await requirePermission(ctx, "generation", "create");
  assertPersonOrAgentAct(ctx, "generate_document", "Agents cannot change vault documents directly.");
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const userId = createdByFor(ctx);
  const count = new Set(args.templateIds).size * new Set(args.companyIds).size;
  if (count > MAX_BATCH_ITEMS) {
    throw new ValidationError("A batch can make at most " + MAX_BATCH_ITEMS + " documents. Pick fewer templates or companies.");
  }
  if (ctx.actor !== "person" && Object.keys(args.own).length > 0) throw new PermissionError("Only a person can answer for one document.");
  const { masterValues, companies, partials, documents } = await prepareBatch(ctx, args);
  const idNumbers = (await mayPrintFullIds(ctx))
    ? await listBatchIdNumbers(ctx, documents.map(({ source, decisions, company, picks, answers, questions }) => ({ template: source, decisions, companyId: company.id, picks, answers, questions })), partials)
    : { fields: [], count: 0 };
  const workspaceId = ctx.workspaceId;

  return getScopedDb(ctx).$transaction(async (tx) => {
    if (options.claim) await holdStepClaim(tx, options.claim);
    const batch = await tx.documentGenerationBatch.create({
      data: {
        id: options.batchId ?? newId(),
        workspaceId,
        createdById: userId,
        primaryCompanyId: companies[0]!.id,
        masterFieldValues: masterValues,
        status: "DRAFT",
      },
    });
    if (options.draft) await claimWizardDraft(tx, ctx, options.draft, batch.id);
    const items: StartedBatchItem[] = [];
    for (const planned of documents) {
      const document = await tx.generatedDocument.create({
        data: {
          id: newId(),
          workspaceId,
          templateId: planned.template.id,
          templateVersion: planned.template.version,
          sharePointRelativeFolderPathSnapshot: planned.template.sharePointRelativeFolderPath,
          companyId: planned.company.id,
          title: planned.title,
          content: "",
          useLetterhead: true,
          status: "DRAFT",
          createdById: userId,
        },
      });
      const item = await tx.documentGenerationBatchItem.create({
        data: {
          id: newId(),
          workspaceId,
          batchId: batch.id,
          templateId: planned.template.id,
          generatedDocumentId: document.id,
          templateVersion: planned.template.version,
          displayOrder: planned.displayOrder,
          status: "NOT_STARTED",
          configuration: toInputJson(planned.configuration),
        },
      });
      items.push({
        itemId: item.id,
        documentId: document.id,
        title: planned.title,
        templateId: planned.template.id,
        companyId: planned.company.id,
        companyName: planned.company.name,
        templateName: planned.template.name,
      });
    }
    // One entry says this run prints ID numbers in full: the fields and how many people, never the values.
    await writeIdNumberAudit(tx, ctx, { batchId: batch.id, ...idNumbers, regenerated: false });
    await writeRecordChangeAudits(tx, ctx, { batchId: batch.id, documents });
    await writeAudit(tx, ctx, {
      action: "GENERATION_BATCH_STARTED",
      resource: "generation",
      resourceId: batch.id,
      summary: "Started a batch of " + countNoun(items.length, "document"),
    });
    return { batchId: batch.id, items };
  });
}

