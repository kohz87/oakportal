import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { goneTemplatesText } from "@/lib/templates/gone/gone-templates-text";
import { findGoneTemplates } from "@/server/generation/find-gone-templates";
import { failureMessage } from "@/server/generation/failure-message";
import { checkAgentAnswers } from "@/server/generation/check-agent-answers";
import { holdStepClaim } from "../../run/hold-step-claim";
import { idForEffect } from "../../run/id-for-effect";
import type { AutomationActionInput, AutomationActionOutput } from "../action-adapter";
import { liveCompanyId } from "../records/live-company-id";
import { buildTemplateValues } from "./build-template-values";
import { flagStepNeedsInput } from "./flag-step-needs-input";
import { findUnmappedPlaceholders } from "./find-unmapped-placeholders";
import { lostResolutionsProblem } from "./lost-resolutions-problem";
import { parsePlaceholderSource } from "./parse-placeholder-source";
import { prepareDocumentConfigSchema } from "./document-step-schemas";
import { printedMissingKeys } from "./printed-missing-keys";
import { readTemplateNeeds } from "./read-template-needs";
import { resolveSubjectCompany } from "./resolve-subject-company";
import { startBatchOnce } from "./start-batch-once";
import { readBatchItems } from "./read-batch-items";

export const NEEDS_COMPANY_TEXT = "No company is known for this document. Choose one for this step, then the step runs again.";

// PREPARE_DOCUMENT (DESIGN 3.9). Makes one DRAFT per template for the subject's company and renders its PDF. It stops at the draft: it
// never finalises, files or sends anything. The batch id comes from the step's effect key, so a repeat finds the batch made before and only
// renders the documents not yet rendered. With no company it waits for "Choose company" (needsInput "company"), and with its template in the recycle bin or turned off for "Choose template".
export async function runPrepareDocumentStep(input: AutomationActionInput): Promise<AutomationActionOutput> {
  assertAutomationCtx(input.ctx);
  const parsed = prepareDocumentConfigSchema.safeParse(input.config ?? {});
  if (!parsed.success) throw new ValidationError("These settings are not valid. Edit the step and save it again.");
  const config = parsed.data;
  const { ctx, claim, effectKey } = input;
  const batchId = idForEffect(effectKey, "batch");

  let items = await readBatchItems(ctx, batchId);
  if (items.length === 0) {
    // A chosen company must still be live: if it is not, the step waits again rather than using another company.
    const companyId = config.chosenCompanyId ? await liveCompanyId(ctx, config.chosenCompanyId) : await resolveSubjectCompany(ctx, input.subject);
    if (!companyId) {
      await flagStepNeedsInput(ctx, claim, "company");
      throw new ValidationError(NEEDS_COMPANY_TEXT);
    }
    const needs = await readTemplateNeeds(ctx, config.templateIds, Object.keys(config.values));
    if (needs.some((template) => !template.found)) {
      const gone = await findGoneTemplates(ctx, config.templateIds);
      await flagStepNeedsInput(ctx, claim, "template");
      throw new ValidationError(goneTemplatesText(gone) + " Choose another template for this step" + (gone.some((one) => one.why === "bin") ? ", or restore it and press Retry." : "."));
    }
    const asking = needs.find((template) => template.asksPeople);
    if (asking) throw new ValidationError("The template " + asking.name + " asks for answers about each person, which an automation cannot give. Use Generate documents to make it.");
    const lost = lostResolutionsProblem(needs, config.values);
    if (lost) throw new ValidationError(lost);
    const neededKeys = needs.flatMap((template) => template.keys);
    // A template edited since the step was saved may no longer ask for a saved setting; that setting is left out.
    const sources = Object.fromEntries(Object.entries(config.values).filter(([key]) => neededKeys.includes(key)));
    const unmapped = findUnmappedPlaceholders(neededKeys, Object.keys(sources));
    if (unmapped.length > 0) throw new ValidationError("Map these placeholders in the step: " + unmapped.join(", ") + ".");
    for (const text of Object.values(sources)) {
      if (!parsePlaceholderSource(text)) throw new ValidationError("A placeholder source in this step is not valid. Choose it again.");
    }
    const built = await buildTemplateValues(ctx, { sources, subject: input.subject, now: new Date() });
    const unanswered = await printedMissingKeys(ctx, { missing: built.missing, templateIds: config.templateIds, companyId, values: built.values });
    if (unanswered.length > 0) throw new ValidationError("There is no answer yet for: " + unanswered.join(", ") + ".");
    checkAgentAnswers(neededKeys, built.values);
    await startBatchOnce(ctx, { batchId, claim, templateIds: config.templateIds, companyId, masterValues: built.values });
    items = await readBatchItems(ctx, batchId);
  }

  for (const item of items) {
    if (item.status === "GENERATED") continue;
    // The render is slow; the lease is checked again before it starts, so a step taken over meanwhile renders nothing.
    await getScopedDb(ctx).$transaction((tx) => holdStepClaim(tx, claim));
    const rendered = await generateBatchItem(ctx, { batchId, itemId: item.id }, { claim });
    if (rendered.status === "FAILED") {
      // The plain line for an unexpected fault is worth another try; a message about the document or template needs a person.
      if (rendered.message === failureMessage(null)) throw new Error(rendered.message);
      throw new ValidationError(rendered.message);
    }
  }
  const first = items[0];
  if (!first?.generatedDocumentId) throw new ConflictError("The document was not made. Retry the step.");
  return { outputKind: "generatedDocument", outputRef: first.generatedDocumentId };
}
