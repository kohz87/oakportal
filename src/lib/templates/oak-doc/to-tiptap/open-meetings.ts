import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter, WordFormat } from "./convert-types";
import { neighbourKey } from "./neighbour-key";
import { sectionNeighbours } from "./section-neighbours";
import { spaceBeside } from "./space-beside";

// The paragraphs at the edges of the new template's parts (its sections and the blocks between them) that would look different beside one neighbour than beside another, and those neighbours. Which of them prints next to which
// is known only when a document is printed, so the space and lines between them are settled there (settle-meetings.ts).
export function openMeetings(cx: Converter, parts: readonly TiptapNode[]): Set<WordFormat> {
  const open = new Set<WordFormat>();
  if (!parts.some(isSectionNode)) return open;
  for (const { first, last, before, after } of sectionNeighbours(cx, parts)) {
    const look = (format: WordFormat, above: WordFormat | undefined, below: WordFormat | undefined) => {
      const key = neighbourKey(format);
      const has = (other: WordFormat | undefined) => (format.spacing.over || format.spacing.under || format.spacing.between) && other !== undefined && neighbourKey(other) === key;
      return JSON.stringify([format.known && spaceBeside(cx, format, above, below), has(above), has(below)]);
    };
    const differ = (format: WordFormat | undefined, others: readonly (WordFormat | undefined)[], isAbove: boolean) => {
      if (!format || new Set(others.map((other) => (isAbove ? look(format, other, undefined) : look(format, undefined, other)))).size < 2) return;
      for (const one of [format, ...others]) if (one) open.add(one);
    };
    differ(first, before, true);
    differ(last, after, false);
  }
  return open;
}
