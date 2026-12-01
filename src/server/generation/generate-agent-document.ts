import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { ValidationError } from "@/lib/errors";
import { findTemplatesAskingPeople } from "./person-answers/find-templates-asking-people";
import { checkAgentAnswers } from "./check-agent-answers";
import { generateBatchItem } from "./generate-batch-item";
import { readPlaceholderKeys } from "./read-placeholder-keys";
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
    select: { placeholders: true, contentJson: true, category: true },
  });
  if (!template) throw new NotFoundError("This template is not available.");
  // The batch schema sets the length limits and trims the keys, so the same rules apply to agent answers.
  const masterValues = parseOrThrow(startGenerationBatchSchema.shape.masterValues, input.answers);
  const neededKeys = [...readPlaceholderKeys(template.placeholders), ...readOakDocAskedTags(template.contentJson, template.category)].filter((key) => !isCompanyDerivedKey(key) && !key.startsWith("item."));
  checkAgentAnswers(neededKeys, masterValues);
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
    message: rendered.message,
  };
}
