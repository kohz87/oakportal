import type { PartialMap } from "../render-types";
import { templatePartialKeys } from "../template-partial-keys";
import type { TiptapNode } from "../tiptap-types";

// The sections a text prints, by reference name, that are not among these: named by the text itself, or by a section it prints, however deep. Each would print as a notice (expand-partial.ts).
// Sections of the text that are switched off count too: they are kept with the document and can be switched on in it.
export function missingSectionKeys(doc: TiptapNode, sections: PartialMap): string[] {
  const seen = new Set<string>();
  const waiting = templatePartialKeys(doc);
  for (let key = waiting.shift(); key !== undefined; key = waiting.shift()) {
    if (seen.has(key)) continue;
    seen.add(key);
    const section = sections.get(key);
    if (section) waiting.push(...templatePartialKeys(section));
  }
  return [...seen].filter((key) => !sections.has(key));
}
