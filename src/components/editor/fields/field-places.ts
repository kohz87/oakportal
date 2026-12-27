import type { Node as ProseNode } from "@tiptap/pm/model";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { pieceRanges } from "../piece-ranges";
import { fieldTokens } from "./field-tokens";

// Where a field is used in a text: in how many places of its words (a signature's line counts as one), the names of the sections they stand in, and the sections it turns on.
export function fieldPlaces(doc: ProseNode, key: string): { count: number; sections: string[]; turnsOn: string[] } {
  const places = fieldTokens(doc, key).map(({ from }) => from);
  doc.descendants((node, pos) => {
    const says: unknown = node.attrs.role;
    if (typeof says === "string") for (const match of says.matchAll(FIELD_TOKEN)) if (match[1] === key) places.push(pos);
  });
  const pieces = pieceRanges(doc);
  const named = (all: (string | undefined)[]) => [...new Set(all.flatMap((title) => (title === undefined ? [] : [sectionLabel(title)])))];
  return {
    count: places.length,
    sections: named(places.sort((a, b) => a - b).map((at) => pieces.find(({ from, to }) => at >= from && at < to)?.attrs?.title)),
    turnsOn: named(pieces.flatMap(({ attrs }) => (attrs?.rule?.field === key ? [attrs.title] : []))),
  };
}
