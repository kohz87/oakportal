import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { newerTemplateHelps } from "@/server/generation/sections/newer-template-helps";
import { renewBatchItem } from "@/server/generation/sections/renew-batch-item";
import { failureMessage } from "@/server/generation/failure-message";
import { holdStepClaim } from "../../run/hold-step-claim";
import { idForEffect } from "../../run/id-for-effect";
import type { AutomationActionInput, AutomationActionOutput } from "../action-adapter";
import { liveCompanyId } from "../records/live-company-id";
import { answerStepTemplates } from "./answer-step-templates";
import { flagStepNeedsInput } from "./flag-step-needs-input";
import { prepareDocumentConfigSchema } from "./document-step-schemas";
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

  const answersFor = (templateIds: string[], companyId: string) => answerStepTemplates(ctx, { claim, subject: input.subject, templateIds, values: config.values, companyId });
  let items = await readBatchItems(ctx, batchId);
  if (items.length === 0) {
    // A chosen company must still be live: if it is not, the step waits again rather than using another company.
    const companyId = config.chosenCompanyId ? await liveCompanyId(ctx, config.chosenCompanyId) : await resolveSubjectCompany(ctx, input.subject);
    if (!companyId) {
      await flagStepNeedsInput(ctx, claim, "company");
      throw new ValidationError(NEEDS_COMPANY_TEXT);
    }
    const masterValues = await answersFor(config.templateIds, companyId);
    await startBatchOnce(ctx, { batchId, claim, templateIds: config.templateIds, companyId, masterValues });
    items = await readBatchItems(ctx, batchId);
  }

  for (const item of items) {
    if (item.status === "GENERATED") continue;
    // The render is slow; the lease is checked again before it starts, so a step taken over meanwhile renders nothing.
    await getScopedDb(ctx).$transaction((tx) => holdStepClaim(tx, claim));
    // A template that couldn't be printed and was put right since is taken as it is now, by the checks of a new step: nobody has written in the document yet.
    if ((await newerTemplateHelps(ctx, { batchId, itemId: item.id })) !== null) {
      const { companyId } = await getScopedDb(ctx).generatedDocument.findFirstOrThrow({ where: { id: item.generatedDocumentId }, select: { companyId: true } });
      const values = await answersFor([item.templateId], companyId!);
      await renewBatchItem(ctx, { batchId, itemId: item.id }, { claim, values });
    }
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
