import type { FormFieldType } from "@/generated/prisma/enums";
import { assertConditionOrder } from "./assert-condition-order";
import { assertNoNewBlankAnswers } from "./rules/assert-no-new-blank-answers";
import { assertUneditableRuleKept } from "./rules/assert-uneditable-rule-kept";
import { isUneditableRule } from "./rules/is-uneditable-rule";
import { resolveConditionTreeValues } from "./rules/resolve-condition-tree-values";

interface Row {
  id: string;
  key: string;
  position: number;
  type: FormFieldType;
  options: unknown;
}

// Checks the rule a save sends and returns what to store. A rule the editor cannot hold is kept unless the person chose
// Replace; the wording of each choice becomes its stored value; every question the rule reads must be above this one.
// `next` undefined means the panel did not touch the rule.
export function prepareFieldCondition(input: {
  stored: unknown;
  next: unknown;
  replaceRule: boolean | undefined;
  field: { id: string };
  rows: readonly Row[];
}): { condition: unknown; replacesRule: boolean } {
  const { stored, next, replaceRule, field, rows } = input;
  assertUneditableRuleKept(stored, next, replaceRule);
  if (next === undefined) return { condition: undefined, replacesRule: false };
  const condition = next === null ? null : resolveConditionTreeValues(next, rows);
  assertNoNewBlankAnswers(stored, condition);
  assertConditionOrder(rows.map((row) => ({ key: row.key, position: row.position, condition: row.id === field.id ? condition : null })));
  return { condition, replacesRule: isUneditableRule(stored) };
}
