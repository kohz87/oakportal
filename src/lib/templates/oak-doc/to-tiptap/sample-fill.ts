import { SAMPLE_AGREEMENT } from "@/lib/templates/agreement/sample-agreement";
import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { isListFieldTag } from "@/lib/templates/oak-doc/is-list-field-tag";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import type { OakDocFill, OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import { RECORD_CODE_CHOICES } from "@/lib/templates/sections/record-code-choices";
import type { ConditionCase } from "./condition-cases";
import { convertedKey } from "./converted-key";
import { isBlankedPersonField } from "./is-blanked-person-field";
import { isStructureTag } from "./is-structure-tag";
import type { WordCopy } from "./prepare-word-copy";
import { repeatOfTag } from "./repeat-of-tag";

export const SAMPLE_RESOLUTIONS = [
  { heading: "ZZ FIRST RESOLUTION", wording: "ZZ wording of the first one.\nZZ its second line.\n\nZZ its second paragraph." },
  { heading: "ZZ SECOND RESOLUTION", wording: "ZZ wording of the second one." },
];

export const SAMPLE_SUBJECT = "ZZ SUBJECT OF THE RESOLUTIONS";

// A day of one digit, so that "01 Dec 2026" and "1 December 2026" show as other than "1 Dec 2026", which is how Oakportal prints it.
const SAMPLE_DAY = "2026-12-01";

// The made-up answers one Word template is filled with for one case, and the same answers by the converted template's keys. Two people are in
// each list unless the case says otherwise, the second one a company; a list of officers, or one Oakportal cannot repeat, has as many as the case says. A detail of a person Oakportal has not is empty where Word prints nothing for it. A field with a date pattern (dated) holds a date. The agreement is the sample one, which printConvertedWords gives the other side.
export function sampleFill({ tags, dated }: Pick<WordCopy, "tags" | "dated">, fields: readonly { tag: string; key: string }[], { values: answers, officers = 1, people: inList = 2, noSubject }: ConditionCase): { fill: OakDocFill; data: Record<string, unknown> } {
  // Every value ends in a full stop, as "Pte. Ltd." does, so that a doubled one shows.
  const sample = (key: string, person = 0) => "ZZ " + key + (person ? " " + person : "") + " Ltd.";
  const items = (noSubject ? "" : SAMPLE_SUBJECT + "\n") + SAMPLE_RESOLUTIONS.map((one) => "## " + one.heading + "\n" + one.wording).join("\n");
  const fill: OakDocFill = { values: { "resolution.items": items }, dates: {}, items: {}, conditionValues: {}, agreement: SAMPLE_AGREEMENT };
  const data: Record<string, unknown> = { "resolution.items": items };
  const listed = isListFieldTag;
  const valueOf = (tag: string, name: string, person = 0) => (dated.includes(tag) ? formatPatternDate(SAMPLE_DAY)! : sample(name, person));
  const datesOf = (names: readonly string[]) => Object.fromEntries(names.filter((name) => dated.includes(name)).map((name) => [name, SAMPLE_DAY]));
  for (const tag of tags) {
    if (isStructureTag(tag) || listed(tag) || tag === "resolution.items" || (isAgreementTag(tag) && !/^agreement\.\w+$/.test(tag)) || /^agreement\.(serviceSections|feeTable|entityAppendix)$/.test(tag)) continue;
    fill.values[tag] = valueOf(tag, convertedKey(tag));
    Object.assign(fill.dates, datesOf([tag]));
    data[convertedKey(tag)] = fill.values[tag];
  }
  for (const [tag, answer] of Object.entries(answers)) {
    const choices = RECORD_CODE_CHOICES.get(convertedKey(tag));
    fill.values[tag] = choices?.find((choice) => choice.value === answer)?.label ?? answer;
    if (choices) fill.conditionValues![tag] = answer;
    delete fill.dates[tag];
    data[convertedKey(tag)] = fill.values[tag];
  }
  for (const tag of tags.filter((one) => one.startsWith("repeat."))) {
    const people = repeatOfTag(tag);
    fill.items[tag] = Array.from({ length: people && people.kind !== "officers" ? inList : officers }, (_one, index) => index + 1).map(
      (person): OakDocItem => ({ dates: datesOf(tags.filter(listed)), values: Object.fromEntries([...tags.filter(listed), "director.isCorporate", "shareholder.isCorporate", "contact.isCorporate", "officer.isCorporate"].map((name) => [name, /\.isCorporate$/.test(name) ? (person === 2 ? "Yes" : "") : people && isBlankedPersonField(people.kind, convertedKey(name)) ? "" : valueOf(name, name, person)])) }),
    );
  }
  for (const { tag, key } of fields) {
    if (tag.startsWith("agreementEntity.")) data[key] = sample(tag, 1);
  }
  return { fill, data };
}
