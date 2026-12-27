import type { Node as ProseNode } from "@tiptap/pm/model";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { copyOwner } from "@/lib/live-doc/people/copy-owner";
import { joinRepeatedTables, type OwnedBlock } from "@/lib/templates/block-look/join-repeated-tables";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Where the tables made in the editor stand that print as more rows of the one above them (join-repeated-tables.ts): above holds the place of each first piece and of those between, below of those between and the last. In a template a section that repeats stands there once.
export function findJoinedTables(doc: ProseNode): { above: Set<number>; below: Set<number> } {
  const found = { above: new Set<number>(), below: new Set<number>() };
  const live = (doc.attrs.live ?? null) as LiveState | null;
  const blocks: (OwnedBlock & { pos: number })[] = [];
  const add = (node: ProseNode, pos: number, copy: { person: string; section: string } | null, index: number) => {
    const json = node.type.name === "table" ? (node.toJSON() as TiptapNode) : { type: node.type.name };
    blocks.push({ node: json, owner: copy?.person ?? null, of: copy && copy.section + ":" + index, pos });
  };
  doc.forEach((node, pos) => {
    if (node.type.name !== OAK_SECTION) return add(node, pos, null, 0);
    // What is off doesn't print, so the tables beside it meet.
    if (node.attrs.use === "off") return;
    const id = String(node.attrs.id);
    const owner = live && copyOwner(live, id);
    const copy = owner ? { person: owner.person.key, section: owner.pattern.attrs.id } : !live && node.attrs.repeat ? { person: id, section: id } : null;
    node.forEach((child, offset, index) => add(child, pos + 1 + offset, copy, index));
  });
  joinRepeatedTables(blocks);
  blocks.forEach(({ node, pos }, at) => {
    if (node.attrs?.goesOn !== true) return;
    found.above.add(blocks[at - 1]!.pos);
    found.below.add(pos);
  });
  return found;
}
