import type { FormField } from "@/generated/prisma/client";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { RepeatSettings } from "@/server/forms/repeat/repeat-types";
import { isRepeatUnsupported } from "@/server/forms/repeat/is-repeat-unsupported";
import { isStaticField } from "@/server/forms/public/static-field-types";

// The section settings and the questions inside a repeat start marker, for the builder's section form. Null for any other row.
export function toRepeatEditable(field: FormField, all: readonly FormField[]): { settings: RepeatSettings; members: { key: string; label: string }[] } | null {
  if (field.type !== "PAGE_BREAK" || field.inputType !== "repeat_start") return null;
  const section = readRepeatSections(all).find((candidate) => candidate.start.id === field.id);
  if (!section) return null;
  const members = section.fields
    .filter((member) => !isStaticField(member.type) && !isRepeatUnsupported(member.type))
    .map((member) => ({ key: member.key, label: member.label?.trim() ? member.label : member.key }));
  return { settings: section.settings, members };
}
