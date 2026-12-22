import type { AutomationGroup } from "@/server/automations/automation-conditions-schema";
import { describeRule } from "@/server/automations/describe-rule";

// One group of conditions in words: "Entity type is Sole proprietor and Name is not empty." Pure.
export function groupSentence(group: AutomationGroup, questions: readonly { key: string; label: string }[]): string {
  // Questions are keyed by their condition field name ("answer.<key>"); the sentence looks an answer up by its question key.
  const labels = Object.fromEntries(questions.map((question) => [question.key.replace(/^answer\./, ""), question.label]));
  return group.rules.map((rule) => describeRule(rule, labels)).join(group.logic === "or" ? " or " : " and ");
}
