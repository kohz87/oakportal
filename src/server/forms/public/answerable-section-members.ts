import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import { isRepeatUnsupported } from "@/server/forms/repeat/is-repeat-unsupported";
import type { PublicFormField } from "./public-form-view";
import { isStaticField } from "./static-field-types";

// The questions of a section that take an answer in each entry (no display rows, no uploads, signatures or name checks).
export function answerableSectionMembers(section: RepeatSection<PublicFormField>): PublicFormField[] {
  return section.fields.filter((member) => !isStaticField(member.type) && !isRepeatUnsupported(member.type));
}
