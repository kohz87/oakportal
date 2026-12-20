import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { StoredChoiceAnswer } from "../choices/choice-answer-types";
import { answerInputName } from "./answer-input-name";
import { CHOICE_CLIP_LIMIT } from "./answer-clip-limit";
import { clipAnswer } from "./clip-answer";
import { readPostedPick } from "./read-posted-pick";

// The ticked boxes of a multiple-choice question, in option order. A locked option the browser did not post (a disabled box) is added.
export function readPostedMultiple(form: FormData, field: { key: string; options: readonly FieldChoice[] }): StoredChoiceAnswer[] {
  const posted = form
    .getAll(answerInputName(field.key))
    .flatMap((raw) => (typeof raw === "string" ? [clipAnswer(raw, CHOICE_CLIP_LIMIT)] : []))
    .filter((value) => value !== "");
  const values = [...new Set(posted)];
  for (const option of field.options) {
    // The browser trims what it posts, so a locked value with outer spaces is compared and kept trimmed.
    const locked = clipAnswer(option.value, CHOICE_CLIP_LIMIT);
    if (option.requiredSelected && locked !== "" && !values.includes(locked)) values.push(locked);
  }
  const rank = (value: string) => {
    const index = field.options.findIndex((option) => option.value === value);
    return index < 0 ? Number.MAX_SAFE_INTEGER : index;
  };
  return values
    .sort((a, b) => rank(a) - rank(b))
    .map((value) => readPostedPick(form, field.key, field.options, value));
}
