import { evaluateCondition } from "../../../src/lib/templates/oak-doc/evaluate-condition";
import { isItemFieldTag } from "../../../src/lib/templates/oak-doc/is-item-field-tag";
import type { OakDocCondition, OakDocFill } from "../../../src/lib/templates/oak-doc/oak-doc-types";
import { convertedKey } from "../../../src/lib/templates/oak-doc/to-tiptap/converted-key";
import { RECORD_CODE_CHOICES } from "../../../src/lib/templates/sections/record-code-choices";

// Each set takes some seconds to print. What is left over is told as printed in no case.
const MAX_SETS = 12;

// The fewest sets of answers, by Word field, that make every condition hold once that holds in none of these fills: each set has the next value of every field that is still waited for.
// One about a person of a list is answered for everybody in it. A field stored as a code is given only codes it can have.
export function coverConditions(conditions: readonly OakDocCondition[], fills: readonly OakDocFill[]): Record<string, string>[] {
  const holds = (condition: OakDocCondition) =>
    fills.some(({ values, conditionValues, items }) => (isItemFieldTag(condition.field) ? Object.values(items).flat().some((person) => evaluateCondition(condition, person.values)) : evaluateCondition(condition, { ...values, ...conditionValues })));
  const wanted = new Map<string, Set<string>>();
  for (const condition of conditions) {
    const { field, operator, value = "" } = condition;
    const codes = RECORD_CODE_CHOICES.get(convertedKey(field));
    if (operator !== "equals" || holds(condition) || (codes && value !== "" && !codes.some((code) => code.value === value))) continue;
    wanted.set(field, (wanted.get(field) ?? new Set()).add(value));
  }
  const most = Math.min(MAX_SETS, Math.max(0, ...[...wanted.values()].map((values) => values.size)));
  return Array.from({ length: most }, (_one, index) => Object.fromEntries([...wanted].flatMap(([field, values]) => ([...values].length > index ? [[field, [...values][index]!]] : []))));
}
