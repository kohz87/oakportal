import { isStaticField } from "@/server/forms/public/static-field-types";
import { isRepeatUnsupported } from "./is-repeat-unsupported";
import type { RepeatSection } from "./repeat-types";

// Removes one entry index from each stored section column array without mutating the input or legacy flat lists.
export function shiftStoredEntries(
  stored: Record<string, unknown>,
  section: RepeatSection,
  removedIndex: number,
): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...stored };
  if (!Number.isInteger(removedIndex) || removedIndex < 0) return copy;

  for (const member of section.fields) {
    if (isStaticField(member.type) || isRepeatUnsupported(member.type)) continue;
    const value = stored[member.key];
    if (!Array.isArray(value)) continue;
    if (member.type === "MULTIPLE_CHOICE" && !value.some(Array.isArray)) continue;
    if (removedIndex >= value.length) continue;

    const next = [...value];
    next.splice(removedIndex, 1);
    copy[member.key] = next;
  }

  return copy;
}
