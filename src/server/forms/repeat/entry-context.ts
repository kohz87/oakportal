import { isStaticField } from "@/server/forms/public/static-field-types";
import { isRepeatUnsupported } from "./is-repeat-unsupported";
import { readEntryValue } from "./read-entry-value";
import type { RepeatSection } from "./repeat-types";

// Builds an answer view for one entry: top-level answers stay intact while section keys resolve to entry N's slot.
export function entryContext(section: RepeatSection, answers: Record<string, unknown>, entry: number): Record<string, unknown> {
  const context: Record<string, unknown> = { ...answers };
  for (const member of section.fields) {
    if (isStaticField(member.type) || isRepeatUnsupported(member.type)) continue;
    context[member.key] = readEntryValue(member.type, answers[member.key], entry);
  }
  return context;
}
