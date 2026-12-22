import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { createdByFor } from "./created-by-for";
import { loadBatchFieldSpecs } from "./load-batch-field-specs";
import { listBatchIdNumbers } from "./id-numbers/list-batch-id-numbers";
import { mayPrintFullIds } from "./id-numbers/may-print-full-ids";
import { writeIdNumberAudit } from "./id-numbers/write-id-number-audit";
import { checkPicks } from "./people/check-picks";
import { checkCompanyAnswers } from "./sources/check-company-answers";
import { loadBatchQuestions } from "./sources/load-batch-questions";
import { loadActiveTemplates } from "./load-active-templates";
import { loadGenerationCompanies } from "./load-generation-companies";
import { planBatchItems } from "./plan-batch-items";
import { MAX_BATCH_ITEMS, startGenerationBatchSchema } from "./schemas";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";

export interface StartedBatchItem {
  itemId: string;
  documentId: string;
  title: string;
  companyId: string;
  companyName: string;
  templateName: string;
}

// Starts a batch: one draft document and one batch item per company and template. Nothing is rendered yet.
// An automation step passes its own batch id (so a repeat makes nothing) and its claim (so a step no longer held writes nothing).
export async function startGenerationBatch(ctx: Ctx, input: unknown, options: { batchId?: string; claim?: StepClaim } = {}) {
  const args = parseOrThrow(startGenerationBatchSchema, input);
  await requirePermission(ctx, "generation", "create");
  assertPersonOrAgentAct(ctx, "generate_document", "Agents cannot change vault documents directly.");
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const userId = createdByFor(ctx);
  const templateIds = [...new Set(args.templateIds)];
  const companyIds = [...new Set(args.companyIds)];
  if (templateIds.length * companyIds.length > MAX_BATCH_ITEMS) {
    throw new ValidationError("A batch can make at most " + MAX_BATCH_ITEMS + " documents. Pick fewer templates or companies.");
  }
  const templates = await loadActiveTemplates(ctx, templateIds);
  const companies = await loadGenerationCompanies(ctx, companyIds);
  const primary = companies[0];
  if (!primary) throw new ValidationError("Choose at least one company.");
  if (args.people) await checkPicks(ctx, { picks: args.people, companyIds });
  // A value must suit the type its template sets or stores (a date must be a date). A type only guessed from the name never refuses.
  const keys = Object.keys(args.masterValues);
  for (const spec of await loadBatchFieldSpecs(ctx, templateIds, keys)) {
    const problem = fieldValueProblem(spec, args.masterValues[spec.key] ?? "");
    if (problem) throw new ValidationError(spec.label + ": " + problem, { masterValues: [spec.label + ": " + problem] });
  }
  const { questions } = await loadBatchQuestions(ctx, templateIds);
  const companyAnswers = await checkCompanyAnswers(ctx, { answers: args.companyAnswers, companyIds, questions });
  const plan = planBatchItems(templates, companies, new Date());
  const idNumbers = (await mayPrintFullIds(ctx))
    ? await listBatchIdNumbers(ctx, plan.map((planned) => ({ templateId: planned.template.id, companyId: planned.company.id, picks: args.people?.[planned.company.id] ?? null })), { questions, answers: companyAnswers })
    : { fields: [], count: 0 };
  const workspaceId = ctx.workspaceId;

  return getScopedDb(ctx).$transaction(async (tx) => {
    if (options.claim) await holdStepClaim(tx, options.claim);
    const batch = await tx.documentGenerationBatch.create({
      data: {
        id: options.batchId ?? newId(),
        workspaceId,
        createdById: userId,
        primaryCompanyId: primary.id,
        masterFieldValues: args.masterValues,
        status: "DRAFT",
      },
    });
    const items: StartedBatchItem[] = [];
    for (const planned of plan) {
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
          configuration: {
            companyName: planned.company.name,
            templateName: planned.template.name,
            ...(args.personAnswers[planned.company.id] ? { personAnswers: args.personAnswers[planned.company.id] } : {}),
            ...(companyAnswers[planned.company.id] ? { companyAnswers: companyAnswers[planned.company.id] } : {}),
            ...(args.people ? { people: args.people[planned.company.id] ?? {} } : {}),
          },
        },
      });
      items.push({
        itemId: item.id,
        documentId: document.id,
        title: planned.title,
        companyId: planned.company.id,
        companyName: planned.company.name,
        templateName: planned.template.name,
      });
    }
    // One entry says this run prints ID numbers in full: the fields and how many people, never the values.
    await writeIdNumberAudit(tx, ctx, { batchId: batch.id, ...idNumbers, regenerated: false });
    await writeAudit(tx, ctx, {
      action: "GENERATION_BATCH_STARTED",
      resource: "generation",
      resourceId: batch.id,
      summary: "Started a batch of " + countNoun(items.length, "document"),
    });
    return { batchId: batch.id, items };
  });
}

