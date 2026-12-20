import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { StoredChoiceAnswer } from "../choices/choice-answer-types";
import { answerInputName } from "./answer-input-name";
import { dropdownValueOfText } from "./dropdown-value-of-text";
import { CHOICE_CLIP_LIMIT } from "./answer-clip-limit";
import { clipAnswer } from "./clip-answer";
import { readPostedMultiple } from "./read-posted-multiple";
import { readPostedPick } from "./read-posted-pick";

export interface PostedChoiceField {
  key: string;
  type: string;
  options: readonly FieldChoice[];
}

// Builds a choice answer from the post, in Oakcloud's stored shape. Un-validated: the validator decides what is kept.
export function readPostedChoice(form: FormData, field: PostedChoiceField): string | StoredChoiceAnswer | StoredChoiceAnswer[] {
  if (field.type === "MULTIPLE_CHOICE") return readPostedMultiple(form, field);
  const raw = form.get(answerInputName(field.key));
  const value = typeof raw === "string" ? clipAnswer(raw, CHOICE_CLIP_LIMIT) : "";
  if (value === "") return "";
  if (field.type === "DROPDOWN") return dropdownValueOfText(field.options, value);
  return readPostedPick(form, field.key, field.options, value);
}
