import { DROPPED_ID_MASK } from "./dropped-id-mask";
import { isStoredIdSlot } from "./is-stored-id-slot";
import type { RepeatSection } from "./repeat-types";

const MARKER = { masked: DROPPED_ID_MASK, cleared: true };

// The stored answers with every saved ID number of one section turned into the "asked again" marker, so the page asks for it again
// and none can be carried to a person it does not belong to. `entries` is how many people the page that was posted showed: when the
// page showed saved IDs (askAll), each of those entries is marked too, even one the draft no longer holds. Other answers stay as they are;
// the input is not changed.
export function withoutSectionIds(stored: Record<string, unknown>, section: RepeatSection, entries = 0, askAll = false): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...stored };
  for (const member of section.fields) {
    const value = stored[member.key];
    const isId = (member as { isIdNumber?: boolean }).isIdNumber === true;
    const held = Array.isArray(value) && value.some(isStoredIdSlot);
    if (!held && !(askAll && isId)) continue;
    const slots = Array.isArray(value) ? value : [];
    const length = askAll ? Math.max(entries, slots.length) : slots.length;
    copy[member.key] = Array.from({ length }, (_, entry) => (isStoredIdSlot(slots[entry]) || askAll ? MARKER : (slots[entry] ?? "")));
  }
  return copy;
}
