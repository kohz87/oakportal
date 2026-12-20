import type { ChoiceAnswerEntry, StoredChoiceAnswer } from "./choice-answer-types";

const DETAIL_LIMIT = 5000;

// The stored shape of one pick: the plain value when there is no Other text and no nested pick (Oakcloud's rule).
export function serializeChoiceEntry(entry: ChoiceAnswerEntry): StoredChoiceAnswer {
  const detailText = entry.detailText.trim().slice(0, DETAIL_LIMIT);
  if (detailText === "" && entry.children.length === 0) return entry.value;
  return {
    value: entry.value,
    ...(detailText !== "" ? { detailText } : {}),
    ...(entry.children.length > 0 ? { children: entry.children.map(serializeChoiceEntry) } : {}),
  };
}
