import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { ChoiceAnswerEntry } from "../choices/choice-answer-types";
import { childInputName } from "./child-input-name";
import { CHOICE_CLIP_LIMIT } from "./answer-clip-limit";
import { clipAnswer } from "./clip-answer";
import { readPostedDetail } from "./read-posted-detail";

// The nested picks posted under a picked option, with their Other text. Locked children the browser did not post are added.
export function readPostedChildren(form: FormData, key: string, optionIndex: number, option: FieldChoice): ChoiceAnswerEntry[] {
  if (option.childOptions.length === 0) return [];
  const name = childInputName(key, optionIndex);
  const posted = option.childSelectionMode === "single"
    ? [form.get(name)].filter((raw): raw is string => typeof raw === "string")
    : form.getAll(name).filter((raw): raw is string => typeof raw === "string");
  // "Pick one" with an always-ticked choice: that choice is the pick and the others are ignored (the page disables them).
  const lockedSingle = option.childSelectionMode === "single" ? option.childOptions.find((child) => child.requiredSelected) : undefined;
  const values = lockedSingle ? [] : posted.map((raw) => clipAnswer(raw, CHOICE_CLIP_LIMIT)).filter((value) => value !== "");
  const entries: ChoiceAnswerEntry[] = [];
  for (const value of values) {
    const childIndex = option.childOptions.findIndex((child) => child.value.trim() === value);
    const detailText = childIndex < 0
      ? ""
      : readPostedDetail(form, key, option.childOptions[childIndex] as FieldChoice, optionIndex, childIndex);
    entries.push({ value, detailText, children: [] });
  }
  option.childOptions.forEach((child, childIndex) => {
    if (!child.requiredSelected || values.includes(child.value) || (lockedSingle && child !== lockedSingle)) return;
    entries.push({ value: child.value, detailText: readPostedDetail(form, key, child, optionIndex, childIndex), children: [] });
  });
  return entries;
}
