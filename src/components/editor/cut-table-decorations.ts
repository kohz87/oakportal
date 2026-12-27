import type { Node as ProseNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { blockLookOf } from "@/lib/templates/block-look/block-look-of";
import { lookCss } from "@/lib/templates/block-look/look-css";
import { settleCutTables } from "@/lib/templates/block-look/settle-cut-tables";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

type Block = { node: ProseNode; pos: number; section: { pos: number; size: number } | null; json: TiptapNode };

// Draws a table that was cut in pieces (look.cut) as the one table it prints as: the pieces meet, also where each stands in a section of its own, and the lines are those settleCutTables gives the printed page.
export function cutTableDecorations(doc: ProseNode): DecorationSet {
  const cutOf = (block: Block | undefined): number | null => (block?.node.type.name === "table" ? ((block.node.attrs.look as { cut?: number } | null)?.cut ?? null) : null);
  const blocks: Block[] = [];
  const add = (node: ProseNode, pos: number, section: Block["section"]) => blocks.push({ node, pos, section, json: { type: node.type.name } });
  doc.forEach((node, pos) => {
    if (node.type.name !== OAK_SECTION) add(node, pos, null);
    else node.forEach((child, offset) => add(child, pos + 1 + offset, { pos, size: node.nodeSize }));
  });
  const pieces = blocks.filter((block) => cutOf(block) !== null);
  if (pieces.length === 0) return DecorationSet.empty;
  for (const piece of pieces) piece.json = piece.node.toJSON() as TiptapNode;
  settleCutTables(blocks.map(({ json }) => json));
  const found: Decoration[] = [];
  const draw = (node: ProseNode, pos: number, json: TiptapNode) => {
    const look = blockLookOf(json);
    if (look) found.push(Decoration.node(pos, pos + node.nodeSize, { style: lookCss(look).map(([name, value]) => name + ":" + value).join(";") }));
  };
  blocks.forEach((block, at) => {
    const cut = cutOf(block);
    if (cut === null) return;
    const { node, pos, section, json } = block;
    draw(node, pos, json);
    node.forEach((row, rowAt, r) => row.forEach((cell, cellAt, c) => draw(cell, pos + 1 + rowAt + 1 + cellAt, json.content![r]!.content![c]!)));
    const above = blocks[at - 1];
    if (section && cutOf(above) === cut && above?.section?.pos !== section.pos) found.push(Decoration.node(section.pos, section.pos + section.size, { class: "tpl-sec-joined" }));
  });
  return DecorationSet.create(doc, found);
}
