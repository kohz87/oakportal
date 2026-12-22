import type { ConversionNote } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

const SHOWN = 3;

// The notes of one part of the report, one row for each different thing, with the places it was found (three, then how many more).
export function groupNotes(notes: readonly ConversionNote[], part: ConversionNote["part"]): { what: string; places: string }[] {
  const places = new Map<string, string[]>();
  for (const note of notes) {
    if (note.part !== part) continue;
    const found = places.get(note.what) ?? [];
    if (!found.includes(note.place)) found.push(note.place);
    places.set(note.what, found);
  }
  return [...places].map(([what, found]) => ({ what, places: found.slice(0, SHOWN).join(" · ") + (found.length > SHOWN ? " · and " + (found.length - SHOWN) + " more places" : "") }));
}
