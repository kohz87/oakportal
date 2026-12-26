import { firstWords } from "@/lib/templates/library/first-words";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export type ChangedWording = { name: string; label: string; words: string };
type Words = ReadonlyMap<string, TiptapNode>;

// The sections of the library whose wording is another one than the page has shown, with how each begins now. One that is gone is not here: publishing names it.
export function changedWordings(shown: Words, now: Words, labelOf: (name: string) => string): ChangedWording[] {
  return [...now].flatMap(([name, wording]) => {
    const was = shown.get(name);
    return was && JSON.stringify(was) !== JSON.stringify(wording) ? [{ name, label: labelOf(name), words: firstWords(wording, "", 400) }] : [];
  });
}
