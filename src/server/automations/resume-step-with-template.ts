import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { goneTemplatesText } from "@/lib/templates/gone/gone-templates-text";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findGoneTemplates } from "@/server/generation/find-gone-templates";
import { prepareDocumentConfigSchema } from "./actions/documents/document-step-schemas";
import { findUnmappedPlaceholders } from "./actions/documents/find-unmapped-placeholders";
import { readTemplateNeeds } from "./actions/documents/read-template-needs";
import { chooseTemplateSchema } from "./choose-template-schema";
import { loadWaitingStep } from "./load-waiting-step";
import { resumeWaitingStep } from "./resume-waiting-step";

// "Choose template": a person picks another template for a step whose own is gone. Kept with the run, for this step only; the automation itself is changed in its builder. A template that
// asks for something this step has no answer for is refused, with what it asks. Needs the approve permission on automations and read on templates.
export async function resumeStepWithTemplate(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertNotAgent(ctx, "A template can only be chosen by a person.");
  const { stepRunId, templateId } = parseOrThrow(chooseTemplateSchema, input);
  await requirePermission(ctx, "automations", "approve");
  await requirePermission(ctx, "templates", "read");
  const waiting = await loadWaitingStep(ctx, stepRunId, "template");
  const { planned } = waiting;
  const mapped = Object.keys(prepareDocumentConfigSchema.safeParse(planned.config).data?.values ?? {});
  const [needs] = await readTemplateNeeds(ctx, [templateId], mapped);
  if (!needs?.found) throw new ValidationError(goneTemplatesText(await findGoneTemplates(ctx, [templateId])) + " Choose another.");
  if (needs.asksPeople) throw new ValidationError(needs.name + " asks for answers about each person, which an automation cannot give. Choose another.");
  const missing = findUnmappedPlaceholders(needs.keys, mapped);
  if (missing.length > 0) throw new ValidationError(needs.name + " also asks for " + missing.join(", ") + ", which this step has no answer for. Choose another, or make the document in Generate documents.");
  planned.config = { ...(planned.config ?? {}), templateIds: [templateId] };
  return resumeWaitingStep(ctx, waiting, { action: "AUTOMATION_TEMPLATE_CHOSEN", name: needs.name, after: { templateId } });
}
