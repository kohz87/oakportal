import { isStaticField } from "@/server/forms/public/static-field-types";
import { hasEntryContent } from "./has-entry-content";
import { isRepeatUnsupported } from "./is-repeat-unsupported";
import type { RepeatSection } from "./repeat-types";

// Counts the stored entries in a repeating section across its answerable members without clamping.
export function countEntries(section: RepeatSection, answers: Record<string, unknown>): number {
  let max = 0;
  for (const member of section.fields) {
    if (isStaticField(member.type) || isRepeatUnsupported(member.type)) continue;
    const raw = answers[member.key];
    let count = 0;
    if (Array.isArray(raw)) {
      if (member.type === "MULTIPLE_CHOICE") {
        count = raw.some(Array.isArray) ? raw.length : hasEntryContent(raw) ? 1 : 0;
      } else {
        count = raw.length;
      }
    } else if (hasEntryContent(raw)) {
      count = 1;
    }
    if (count > max) max = count;
  }
  return max;
}
