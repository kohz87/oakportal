import type { ChoiceAnswerEntry, ChoiceLabelNode } from "./choice-answer-types";

// One pick as people read it: "Label (detail; child, child)". The label comes from the option, else the stored value.
export function formatChoiceEntry(entry: ChoiceAnswerEntry, options: readonly ChoiceLabelNode[]): string {
  const option = options.find((candidate) => candidate.value === entry.value);
  const label = option?.label ?? entry.value;
  const childText = entry.children.map((child) => formatChoiceEntry(child, option?.childOptions ?? [])).join(", ");
  const notes = [entry.detailText, childText].filter((part) => part !== "");
  return notes.length > 0 ? `${label} (${notes.join("; ")})` : label;
}
