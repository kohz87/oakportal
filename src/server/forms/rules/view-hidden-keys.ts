import { isEmptyRuleValue } from "./is-empty-rule-value";
import { pruneHiddenAnswers, type RuleField } from "./prune-hidden-answers";

// The questions to leave out of a staff view (a response or a draft): hidden by their rules and not answered. A stored
// answer is always shown, even when the rules would hide its question now (an older response collected before they applied).
export function viewHiddenKeys(fields: readonly RuleField[], answers: Record<string, unknown>): Set<string> {
  const { hidden } = pruneHiddenAnswers(fields, answers);
  return new Set([...hidden].filter((key) => !Object.hasOwn(answers, key) || isEmptyRuleValue(answers[key])));
}
