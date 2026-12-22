import type { ExpandedBlock } from "@/lib/templates/render-types";
import type { RepeatRow } from "@/lib/templates/repeats/repeat-row";
import { OAK_SIGNATURE, type SectionAttrs, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { SignPlace } from "./sign-mark";
import { signPlace } from "./sign-place";

// Whom each signature block of a document is for. A made document's blocks have ids of their own (nameSignatures), so adding or deleting anything
// leaves the keys of the others as they were; a template's are counted within their section and person. No two share a key. keyOf says who stands
// in the key for a block an {{#each}} wrote out, when that person was replaced.
export function placeSignatures(
  parts: readonly { section: SectionAttrs | null; row: RepeatRow | null; expanded: readonly ExpandedBlock[] }[],
  keyOf: (person: SignatureAttrs["person"]) => string | null = () => null,
): Map<TiptapNode, SignPlace> {
  const counts = new Map<string, number>();
  const places = new Map<TiptapNode, SignPlace>();
  for (const { section, row, expanded } of parts) {
    const holder = JSON.stringify([section?.id ?? null, row?.key ?? null]);
    const stack = expanded.map((block) => block.node).reverse();
    for (let node = stack.pop(); node; node = stack.pop()) {
      if (node.type === OAK_SIGNATURE) {
        const count = (counts.get(holder) ?? 0) + 1;
        counts.set(holder, count);
        const { id, person } = node.attrs as SignatureAttrs;
        places.set(node, signPlace(section, row, id ?? String(count), keyOf(person)));
      }
      stack.push(...[...(node.content ?? [])].reverse());
    }
  }
  return places;
}
