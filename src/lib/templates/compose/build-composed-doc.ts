import { renewCuts } from "@/lib/templates/block-look/renew-cuts";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SECTION, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { renewSectionIds } from "@/lib/templates/sections/renew-section-ids";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// One picked part: the template it is from, its section's settings (null for text outside sections, which always prints, so it becomes a
// required section) and its blocks. piece: which part of that template it is, counted from the top.
export type ComposedPart = { source: string; attrs: SectionAttrs | null; title: string; blocks: readonly TiptapNode[]; piece?: number };

// The document of a new template: one section for each part, in order, all with new ids. A reference follows its section when both came from
// the same template; any other keeps an id that no section has, so it shows as missing. Two templates may use the same ids: they are never
// mixed up. makeId is passed in, as in renewSectionIds.
export function buildComposedDoc(parts: readonly ComposedPart[], makeId: () => string): TiptapNode {
  const taken = new Set(parts.flatMap(({ attrs, blocks }) => [...(attrs ? [attrs.id] : []), ...blocks.flatMap(listRefs)]));
  const freshId = () => {
    let id = makeId();
    while (taken.has(id)) id = makeId();
    taken.add(id);
    return id;
  };
  // A table cut in pieces stays one table only while its parts follow one another as they did in their template.
  let [cuts, numbers] = [0, new Map<number, number>()];
  const nodes = parts.map(({ source, attrs, title, blocks: own, piece }, index): TiptapNode => {
    const before = parts[index - 1];
    if (before?.source !== source || (piece ?? 0) <= (before.piece ?? -1)) numbers = new Map();
    const blocks = renewCuts(own, numbers, () => ++cuts);
    return { type: OAK_SECTION, attrs: attrs ?? newSectionAttrs(freshId(), title, "required"), content: blocks.length > 0 ? blocks : [{ type: "paragraph" }] };
  });
  const content: TiptapNode[] = [];
  for (const source of new Set(parts.map((part) => part.source))) {
    const places = parts.flatMap((part, at) => (part.source === source ? [at] : []));
    const renewed = renewSectionIds({ type: "doc", content: places.map((at) => nodes[at]!) }, freshId).doc.content;
    places.forEach((at, i) => (content[at] = renewed[i]!));
  }
  return { type: "doc", content };
}
