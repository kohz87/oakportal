import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { goneTemplatesText } from "@/lib/templates/gone/gone-templates-text";
import { checkAgentAnswers } from "@/server/generation/check-agent-answers";
import { findGoneTemplates } from "@/server/generation/find-gone-templates";
import type { AutomationActionInput } from "../action-adapter";
import { buildTemplateValues } from "./build-template-values";
import { findUnmappedPlaceholders } from "./find-unmapped-placeholders";
import { flagStepNeedsInput } from "./flag-step-needs-input";
import { lostResolutionsProblem } from "./lost-resolutions-problem";
import { parsePlaceholderSource } from "./parse-placeholder-source";
import { printedMissingKeys } from "./printed-missing-keys";
import { readTemplateNeeds } from "./read-template-needs";

// The step's answers for these templates as they are now, or the reason why it can't make them, in words. A batch is started with them, and a document that is not made yet takes a newer text of its template only with them, so
// that text is never printed with less than a new step would ask for.
export async function answerStepTemplates(ctx: Ctx, input: { claim: AutomationActionInput["claim"]; subject: AutomationActionInput["subject"]; templateIds: string[]; values: Readonly<Record<string, string>>; companyId: string }): Promise<Record<string, string>> {
  const { templateIds, values, companyId } = input;
  const needs = await readTemplateNeeds(ctx, templateIds, Object.keys(values));
  if (needs.some((template) => !template.found)) {
    const gone = await findGoneTemplates(ctx, templateIds);
    await flagStepNeedsInput(ctx, input.claim, "template");
    throw new ValidationError(goneTemplatesText(gone) + " Choose another template for this step" + (gone.some((one) => one.why === "bin") ? ", or restore it and press Retry." : "."));
  }
  const asking = needs.find((template) => template.asksPeople);
  if (asking) throw new ValidationError("The template " + asking.name + " asks for answers about each person, which an automation cannot give. Use Generate documents to make it.");
  const lost = lostResolutionsProblem(needs, values);
  if (lost) throw new ValidationError(lost);
  const neededKeys = needs.flatMap((template) => template.keys);
  // A template edited since the step was saved may no longer ask for a saved setting; that setting is left out.
  const sources = Object.fromEntries(Object.entries(values).filter(([key]) => neededKeys.includes(key)));
  const unmapped = findUnmappedPlaceholders(neededKeys, Object.keys(sources));
  if (unmapped.length > 0) throw new ValidationError("Map these placeholders in the step: " + unmapped.join(", ") + ".");
  for (const text of Object.values(sources)) {
    if (!parsePlaceholderSource(text)) throw new ValidationError("A placeholder source in this step is not valid. Choose it again.");
  }
  const built = await buildTemplateValues(ctx, { sources, subject: input.subject, now: new Date() });
  const unanswered = await printedMissingKeys(ctx, { missing: built.missing, templateIds, companyId, values: built.values });
  if (unanswered.length > 0) throw new ValidationError("There is no answer yet for: " + unanswered.join(", ") + ".");
  checkAgentAnswers(neededKeys, built.values);
  return built.values;
}
