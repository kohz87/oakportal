import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { isItemFieldTag } from "@/lib/templates/oak-doc/is-item-field-tag";
import type { OakDocFill, OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import { RECORD_CODE_CHOICES } from "@/lib/templates/sections/record-code-choices";
import type { ConditionCase } from "./condition-cases";
import { convertedKey } from "./converted-key";
import { isStructureTag } from "./is-structure-tag";
import { repeatOfTag } from "./repeat-of-tag";

export const SAMPLE_RESOLUTIONS = [
  { heading: "ZZ FIRST RESOLUTION", wording: "ZZ wording of the first one." },
  { heading: "ZZ SECOND RESOLUTION", wording: "ZZ wording of the second one." },
];
const LIST_FIELD = /^(signer|authorisedRepresentative)\./;

// The made-up answers one Word template is filled with for one case, and the same answers by the converted template's keys. Two people are in
// each list, the second one a company; a list that becomes one person, or that prints once, has one.
export function sampleFill(tags: readonly string[], fields: readonly { tag: string; key: string; list: string | null }[], { values: answers }: ConditionCase): { fill: OakDocFill; data: Record<string, unknown> } {
  // Every value ends in a full stop, as "Pte. Ltd." does, so that a doubled one shows.
  const sample = (key: string, person = 0) => "ZZ " + key + (person ? " " + person : "") + " Ltd.";
  const fill: OakDocFill = { values: { "resolution.items": SAMPLE_RESOLUTIONS.map((one) => "## " + one.heading + "\n" + one.wording).join("\n") }, dates: {}, items: {}, conditionValues: {} };
  const data: Record<string, unknown> = {};
  const listed = (tag: string) => isItemFieldTag(tag) || LIST_FIELD.test(tag);
  for (const tag of tags) {
    if (isStructureTag(tag) || listed(tag) || tag === "resolution.items" || (isAgreementTag(tag) && !/^agreement\.\w+$/.test(tag)) || /^agreement\.(serviceSections|feeTable|entityAppendix)$/.test(tag)) continue;
    fill.values[tag] = sample(convertedKey(tag, null));
    data[convertedKey(tag, null)] = fill.values[tag];
  }
  for (const [tag, answer] of Object.entries(answers)) {
    const choices = RECORD_CODE_CHOICES.get(convertedKey(tag, null));
    fill.values[tag] = choices?.find((choice) => choice.value === answer)?.label ?? answer;
    if (choices) fill.conditionValues![tag] = answer;
    data[convertedKey(tag, null)] = fill.values[tag];
  }
  for (const tag of tags.filter((one) => one.startsWith("repeat."))) {
    const people = repeatOfTag(tag);
    fill.items[tag] = (people && "kind" in people ? [1, 2] : [1]).map(
      (person): OakDocItem => ({ dates: {}, values: Object.fromEntries([...tags.filter(listed), "director.isCorporate", "shareholder.isCorporate", "contact.isCorporate", "officer.isCorporate"].map((name) => [name, /\.isCorporate$/.test(name) ? (person === 2 ? "Yes" : "") : sample(name, person)])) }),
    );
  }
  for (const { tag, key, list } of fields) {
    const people = list ? repeatOfTag(list) : null;
    if (list && people && "officer" in people) data[key] = fill.items[list]?.[0]?.values[tag];
    else if (LIST_FIELD.test(tag) || tag.startsWith("agreementEntity.")) data[key] = sample(tag, 1);
  }
  return { fill, data };
}
