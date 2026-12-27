import type { Ctx } from "@/lib/ctx/types";
import { checkAgentAnswers } from "@/server/generation/check-agent-answers";
import { goneTemplatesText } from "@/lib/templates/gone/gone-templates-text";
import { listTemplateProblems } from "@/server/generation/list-template-problems";
import { findGoneTemplates } from "@/server/generation/find-gone-templates";
import { isPersonOnlyAnswerKey } from "@/server/generation/is-person-only-answer-key";
import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { AutomationTriggerName } from "./automation-kinds";
import { parsePlaceholderSource } from "./actions/documents/parse-placeholder-source";
import { prepareDocumentConfigSchema } from "./actions/documents/document-step-schemas";
import { findUnmappedPlaceholders } from "./actions/documents/find-unmapped-placeholders";
import { lostResolutionsProblem } from "./actions/documents/lost-resolutions-problem";
import { readTemplateNeeds } from "./actions/documents/read-template-needs";

// Why a "Prepare a document" step cannot be turned on yet, in plain words (none when it can). Refused: a template with a section that is missing, one that asks about each person,
// a placeholder with no source, a source that cannot be read, a source from a form answer on another trigger, and an ID number a person must fill in.
// evenOff: the template may be off, because it is about to be turned on.
export async function problemsForPrepareDocument(ctx: Ctx, trigger: AutomationTriggerName, config: unknown, options: { evenOff?: boolean } = {}): Promise<string[]> {
  const parsed = prepareDocumentConfigSchema.safeParse(config ?? {});
  if (!parsed.success) return ["Choose a template for the document step."];
  const problems: string[] = [];
  const needs = await readTemplateNeeds(ctx, parsed.data.templateIds, Object.keys(parsed.data.values), options);
  for (const template of needs) {
    if (!template.found) problems.push(goneTemplatesText(await findGoneTemplates(ctx, [template.id])) + " Choose another template in the document step.");
    else if (template.asksPeople) {
      problems.push("The template " + template.name + " asks for answers about each person, which an automation cannot give. Use Generate documents to make it.");
    }
  }
  problems.push(...(await listTemplateProblems(ctx, needs.filter((template) => template.found).map((template) => template.id), Object.keys(parsed.data.values))));
  const lost = lostResolutionsProblem(needs, parsed.data.values);
  if (lost) problems.push(lost);
  const neededKeys = needs.flatMap((template) => template.keys);
  const unmapped = findUnmappedPlaceholders(neededKeys, Object.keys(parsed.data.values));
  if (unmapped.length > 0) problems.push("Map these placeholders in the document step: " + unmapped.join(", ") + ".");
  const personOnly = neededKeys.filter(isPersonOnlyAnswerKey);
  if (personOnly.length > 0) problems.push("A person fills in these ID numbers, so an automation cannot: " + personOnly.join(", ") + ".");
  for (const [key, text] of Object.entries(parsed.data.values)) {
    // A saved setting no template asks for is left out when the step runs.
    if (!neededKeys.includes(key)) continue;
    const source = parsePlaceholderSource(text);
    if (!source) problems.push("The source for " + key + " in the document step is not valid. Choose it again.");
    else if (source.kind === "answer" && trigger !== "FORM_SUBMITTED") {
      problems.push("The source for " + key + " takes a form answer, which only works when a response is submitted. Choose another source.");
    } else if (source.kind === "const" && !isPersonOnlyAnswerKey(key)) {
      const code = key === RESOLUTIONS_TEXT_KEY ? null : typedCodeProblem(source.text);
      if (code) problems.push("The fixed text for " + key + " in the document step: " + code);
      try {
        checkAgentAnswers([key], { [key]: source.text });
      } catch {
        problems.push("The fixed text for " + key + " in the document step looks like an ID number or a secret. Remove it.");
      }
    }
  }
  return problems;
}
