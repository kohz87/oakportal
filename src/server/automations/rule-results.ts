import { evaluateAutomationConditions } from "./run/evaluate-automation-conditions";
import type { AutomationConditions } from "./automation-conditions-schema";
import { describeRule } from "./describe-rule";

// Each condition on its own, true or false for one response, in the order the builder lists them. Uses the runner's own checker, so the
// answer cannot differ from a real run. Pure.
export function ruleResults(
  conditions: AutomationConditions,
  facts: Record<string, unknown>,
  questionLabels: Record<string, string>,
): { label: string; met: boolean }[] {
  if (!("groups" in conditions)) return [];
  const results: { label: string; met: boolean }[] = [];
  for (const group of conditions.groups) {
    for (const rule of group.rules) {
      const single = { groups: [{ logic: "and" as const, rules: [rule] }] };
      results.push({ label: describeRule(rule, questionLabels), met: evaluateAutomationConditions(single, facts).met });
    }
  }
  return results;
}
