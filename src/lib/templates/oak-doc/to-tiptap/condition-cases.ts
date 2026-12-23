import { isItemFieldTag } from "@/lib/templates/oak-doc/is-item-field-tag";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { RECORD_CODE_CHOICES } from "@/lib/templates/sections/record-code-choices";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { convertedKey } from "./converted-key";

// officers: how many people hold each post the file repeats text for; one unless it says so. people: how many are in any other list, two unless it says so. noSubject: nothing stands above the first
// resolution.
export type ConditionCase = { when: string; values: Record<string, string>; officers?: number; people?: number; noSubject?: true };
const MAX_CASES = 40;

// The sets of answers that make each condition go every way: everything answered, everything blank, and for each field a condition tests, a
// blank, "No" and each value it is compared with. A code (the entity type) is given as its code. Conditions about one person of a list
// are not here. With officers (the file repeats text for the holders of a post) two and three people hold it too. There is a limit; untested counts the conditions it leaves partly untried.
export function conditionCases(conditions: readonly OakDocCondition[], officers = false, resolutions = false): { cases: ConditionCase[]; untested: number } {
  const wanted = new Map<string, Set<string>>();
  for (const { field, operator, value } of conditions) {
    if (isItemFieldTag(field)) continue;
    const answers = wanted.get(field) ?? new Set([""]);
    wanted.set(field, answers);
    const codes = RECORD_CODE_CHOICES.get(convertedKey(field));
    if (codes) codes.slice(0, 2).forEach((code) => answers.add(code.value));
    else if (operator === "truthy") answers.add("No");
    if (operator !== "truthy" && value && value.trim() === value && (!codes || codes.some((code) => code.value === value))) answers.add(value);
  }
  const single = [...wanted].flatMap(([field, answers]) =>
    [...answers].map((answer): ConditionCase => ({ when: ruleFieldLabel(convertedKey(field)) + (answer ? " is " + answer : " is blank"), values: { [field]: answer } })),
  );
  const blank = wanted.size > 1 ? [{ when: "All of these are blank", values: Object.fromEntries([...wanted.keys()].map((field) => [field, ""])) }] : [];
  const posts: ConditionCase[] = officers ? [{ when: "Two people hold the post", values: {}, officers: 2 }, { when: "Three people hold the post", values: {}, officers: 3 }] : [];
  const subject: ConditionCase[] = resolutions ? [{ when: "The resolutions have no subject line", values: {}, noSubject: true }] : [];
  const all: ConditionCase[] = [{ when: "Everything is filled in", values: {} }, ...posts, ...subject, ...blank, ...single];
  const left = new Set(all.slice(MAX_CASES).flatMap((one) => Object.keys(one.values)));
  return { cases: all.slice(0, MAX_CASES), untested: conditions.filter((condition) => left.has(condition.field)).length };
}
