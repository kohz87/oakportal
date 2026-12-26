import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { noResolutionPlaceText } from "@/lib/templates/resolutions/no-resolution-place-text";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ValidationError } from "@/lib/errors";
import { findTemplatesAskingPeople } from "./person-answers/find-templates-asking-people";
import { checkAgentAnswers } from "./check-agent-answers";
import { goneTemplatesText } from "@/lib/templates/gone/gone-templates-text";
import { findGoneTemplates } from "./find-gone-templates";
import { generateBatchItem } from "./generate-batch-item";
import { keysToGive } from "./keys-to-give";
import { listNeededKeys } from "./list-needed-keys";
import { startGenerationBatch } from "./start-generation-batch";
import { startGenerationBatchSchema } from "./schemas";

// Makes one draft from a template for one company, and renders its PDF. It runs the batch steps in order (start, then
// generate) under the agent's own ctx, so each step's guard sees the generate_document pass. It never finalises, files,
// or sends anything: a person does that.
export async function generateAgentDocument(
  ctx: Ctx,
  input: { templateId: string; companyId: string; answers: Record<string, string> },
) {
  await requirePermission(ctx, "templates", "read");
  const template = await getScopedDb(ctx).documentTemplate.findFirst({
    where: { id: input.templateId, deletedAt: null, isActive: true },
    select: { id: true, name: true },
  });
  if (!template) throw new NotFoundError(goneTemplatesText(await findGoneTemplates(ctx, [input.templateId])) + " Use list_templates to choose another.");
  // The batch schema sets the length limits and trims the keys, so the same rules apply to agent answers.
  const masterValues = parseOrThrow(startGenerationBatchSchema.shape.masterValues, input.answers);
  const needed = (await listNeededKeys(ctx, [template.id])).get(template.id);
  const given = Object.keys(masterValues).filter((key) => masterValues[key]!.trim() !== "");
  if (needed && given.includes(RESOLUTIONS_TEXT_KEY) && !keysToGive(needed, given).includes(RESOLUTIONS_TEXT_KEY)) throw new ValidationError(noResolutionPlaceText(template.name));
  checkAgentAnswers(needed ? keysToGive(needed, given) : [], masterValues);
  if ((await findTemplatesAskingPeople(ctx, [input.templateId])).size > 0) {
    throw new ValidationError("This template asks for answers about each person, which an agent cannot give. Use Generate documents to make it.");
  }

  const started = await startGenerationBatch(ctx, {
    templateIds: [input.templateId],
    companyIds: [input.companyId],
    masterValues,
  });
  const item = started.items[0];
  if (!item) throw new ConflictError("The document could not be started. Try again.");
  const rendered = await generateBatchItem(ctx, { batchId: started.batchId, itemId: item.itemId });
  return {
    documentId: item.documentId,
    title: item.title,
    status: "DRAFT" as const,
    rendered: rendered.status,
    missing: rendered.missing,
    leftBlank: rendered.blank,
    // What a person still has to see to beside the missing fields: a list with nobody in it, a resolution without words.
    stillNeeded: rendered.needs,
    message: rendered.message,
  };
}
