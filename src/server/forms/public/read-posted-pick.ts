import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { matchChoiceOption } from "../choices/match-choice-option";
import { serializeChoiceEntry } from "../choices/serialize-choice-entry";
import type { StoredChoiceAnswer } from "../choices/choice-answer-types";
import { readPostedChildren } from "./read-posted-children";
import { readPostedDetail } from "./read-posted-detail";

// One posted top-level pick in the stored shape: its Other text and its nested picks. A value that is not an option is kept as
// posted, for the validator to refuse.
export function readPostedPick(form: FormData, key: string, options: readonly FieldChoice[], value: string): StoredChoiceAnswer {
  const option = matchChoiceOption(options, value);
  if (!option) return value;
  const index = options.indexOf(option);
  const detailText = readPostedDetail(form, key, option, index);
  const children = readPostedChildren(form, key, index, option);
  return serializeChoiceEntry({ value, detailText, children });
}
