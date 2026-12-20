import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import { answerableSectionMembers } from "./answerable-section-members";
import type { PublicFormField } from "./public-form-view";

// The members whose answers an add or a remove rewrites: a read-only (prefilled) question is left as it is.
export function columnMembers(section: RepeatSection<PublicFormField>): PublicFormField[] {
  return answerableSectionMembers(section).filter((member) => !member.isReadOnly);
}
