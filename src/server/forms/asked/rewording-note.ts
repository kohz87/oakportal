import { countNoun } from "@/lib/labels/count-noun";

// What the builder says after a question with answers was reworded. Null when nobody answered it under another wording.
export function rewordingNote(count: { kept: number; older: number }): string | null {
  const lines: string[] = [];
  if (count.kept > 0) lines.push(countNoun(count.kept, "answer") + (count.kept === 1 ? " was given under the old wording. It keeps it." : " were given under the old wording. They keep it."));
  if (count.older > 0) lines.push(countNoun(count.older, "older answer") + (count.older === 1 ? " has no wording stored, so it shows the new one." : " have no wording stored, so they show the new one."));
  return lines.length === 0 ? null : lines.join(" ");
}
