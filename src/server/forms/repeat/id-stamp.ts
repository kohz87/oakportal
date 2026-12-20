import { createHash } from "node:crypto";
import { isClearedSlot } from "./is-cleared-slot";
import { isStoredIdSlot } from "./is-stored-id-slot";
import type { RepeatSection } from "./repeat-types";

// A short stamp of which saved ID numbers a draft holds in one section, in which entry (a digest of the encrypted text, never the ID).
// The page carries the stamp it was drawn with; an ID is carried over to an entry only when the stamp still matches, so an out of
// date page (another tab removed or added a person) can never pair a saved ID with the wrong person. Empty when no ID is saved.
export function idStamp(section: RepeatSection, stored: Record<string, unknown>): string {
  const columns: Record<string, string[]> = {};
  for (const member of section.fields) {
    const value = stored[member.key];
    if (!Array.isArray(value) || !value.some((slot) => isStoredIdSlot(slot) || isClearedSlot(slot))) continue;
    const slots = value.map((slot) => (isStoredIdSlot(slot) ? createHash("sha256").update(slot.encrypted).digest("hex").slice(0, 12) : isClearedSlot(slot) ? "c" : ""));
    // A blank slot at the end is an entry just added (Add pressed twice, or another tab): it holds no ID, so it does not change the stamp.
    while (slots.length > 0 && slots[slots.length - 1] === "") slots.pop();
    columns[member.key] = slots;
  }
  if (Object.keys(columns).length === 0) return "";
  return createHash("sha256").update(JSON.stringify(columns)).digest("hex").slice(0, 16);
}
