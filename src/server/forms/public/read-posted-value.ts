import { publicOptionToChoice } from "./public-option-to-choice";
import { readPostedAnswer } from "./read-posted-answer";
import { readPostedChoice } from "./read-posted-choice";
import { readPostedSignature } from "./read-posted-signature";
import type { PublicFormField } from "./public-form-view";

// What was posted for one question, whatever its type: a choice in Oakcloud's stored shape (Other text, nested picks, locked
// ticks), a signature as its typed name or drawn picture, otherwise its text (a split phone and a time with its zone joined). The field's key names the control, so an entry
// of a repeating section ("name#1") reads its own control.
export function readPostedValue(form: FormData, field: PublicFormField): unknown {
  if (field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE" || field.type === "DROPDOWN") {
    return readPostedChoice(form, { key: field.key, type: field.type, options: field.options.map(publicOptionToChoice) });
  }
  if (field.type === "SIGNATURE") return readPostedSignature(form, field.key);
  return readPostedAnswer(form, field);
}
