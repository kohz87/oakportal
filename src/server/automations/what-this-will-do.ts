import type { AutomationActionName, AutomationTriggerName } from "./automation-kinds";
import type { AutomationConditions } from "./automation-conditions-schema";
import { describeRule } from "./describe-rule";
import { openingSentence } from "./opening-sentence";
import { stepSentence } from "./step-sentence";
import type { StepNames } from "./step-names";

// The plain-words description of what an automation does, one sentence per part: the trigger, the "Only if" conditions, each step, and a last
// line saying nothing goes to the client. Pure: the builder's side panel and the dry run both use it.
export function whatThisWillDo(input: {
  trigger: AutomationTriggerName;
  formTitle: string | null;
  conditions: AutomationConditions;
  questionLabels?: Record<string, string>;
  steps: { actionType: AutomationActionName; config: Record<string, unknown> }[];
  names?: StepNames;
}): string[] {
  const labels = input.questionLabels ?? {};
  const sentences = [openingSentence(input.trigger, input.formTitle)];
  if ("groups" in input.conditions) {
    const groups = input.conditions.groups.map((group) => group.rules.map((rule) => describeRule(rule, labels)).join(group.logic === "or" ? " or " : " and "));
    sentences.push("Only if " + groups.join("; or ") + ".");
  }
  if (input.steps.length === 0) sentences.push("Nothing will happen yet. Add a step.");
  sentences.push(...input.steps.map((step) => stepSentence(step, input.names)));
  sentences.push("It never sends anything to the client.");
  return sentences;
}
