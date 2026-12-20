import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { isStaticField } from "./static-field-types";
import { readPostedValue } from "./read-posted-value";
import { readRepeatAnswers } from "./read-repeat-answers";
import type { PublicFormField } from "./public-form-view";

// The answers in a posted form, keyed by field key. Only the form's own fields are read; anything else posted is ignored.
// A choice is read in Oakcloud's stored shape (Other text and nested picks included; a locked box the browser did not post is
// added), and a signature is a typed name or a drawn picture (never clipped to the length of a text answer).
// A repeating section's questions are read entry by entry (one array each, one slot per entry); see readRepeatAnswers.
export function answersFromFormData(form: FormData, fields: readonly PublicFormField[]): Record<string, unknown> {
  const answers: Record<string, unknown> = {};
  const sections = readRepeatSections(fields);
  const inSection = new Set(sections.flatMap((section) => section.fields.map((member) => member.key)));
  for (const field of fields) {
    if (isStaticField(field.type) || field.isReadOnly || field.type === "FILE_UPLOAD" || inSection.has(field.key)) continue;
    answers[field.key] = readPostedValue(form, field);
  }
  return { ...answers, ...readRepeatAnswers(form, sections) };
}
