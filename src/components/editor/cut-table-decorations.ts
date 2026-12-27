import type { Node as ProseNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { blockLookOf } from "@/lib/templates/block-look/block-look-of";
import { lookCss } from "@/lib/templates/block-look/look-css";
import { settleCutTables } from "@/lib/templates/block-look/settle-cut-tables";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { findJoinedTables } from "./find-joined-tables";

type Block = { node: ProseNode; pos: number; json: TiptapNode };

// Draws a table that was cut in pieces (look.cut) as the one table it prints as: the pieces meet, also where each stands in a section of its own (so do the tables made in the editor that repeat, find-joined-tables.ts), and the lines are those settleCutTables gives the printed page.
export function cutTableDecorations(doc: ProseNode): DecorationSet {
  const cutOf = (block: Block | undefined): number | null => (block?.node.type.name === "table" ? ((block.node.attrs.look as { cut?: number } | null)?.cut ?? null) : null);
  const blocks: Block[] = [];
  const add = (node: ProseNode, pos: number) => blocks.push({ node, pos, json: { type: node.type.name } });
  doc.forEach((node, pos) => {
    if (node.type.name !== OAK_SECTION) add(node, pos);
    // What is off doesn't print, so the piece beside it has the frame.
    else if (node.attrs.use !== "off") node.forEach((child, offset) => add(child, pos + 1 + offset));
  });
  const joined = findJoinedTables(doc);
  const pieces = blocks.filter((block) => cutOf(block) !== null);
  if (pieces.length + joined.below.size === 0) return DecorationSet.empty;
  for (const piece of pieces) piece.json = piece.node.toJSON() as TiptapNode;
  settleCutTables(blocks.map(({ json }) => json));
  const found: Decoration[] = [];
  const draw = (node: ProseNode, pos: number, json: TiptapNode) => {
    const look = blockLookOf(json);
    // A piece goes over the line above it by no less than the thinnest line the screen draws on a sheet of this size (run-sheets.ts).
    if (look) found.push(Decoration.node(pos, pos + node.nodeSize, { style: lookCss(look).map(([name, value]) => name + ":" + (name === "margin-top" ? "min(" + value + ",var(--oak-line,0px))" : value)).join(";") }));
  };
  blocks.forEach((block) => {
    const [goesOn, isAbove] = [joined.below.has(block.pos), joined.above.has(block.pos)];
    // Each piece goes over the line of the one above it, as the lines of two rows are one.
    if (goesOn || isAbove) found.push(Decoration.node(block.pos, block.pos + block.node.nodeSize, { class: [...(goesOn ? ["oak-goes-on"] : []), ...(isAbove ? ["oak-goes-under"] : [])].join(" ") }));
    if (cutOf(block) === null) return;
    const { node, pos, json } = block;
    draw(node, pos, json);
    node.forEach((row, rowAt, r) => row.forEach((cell, cellAt, c) => draw(cell, pos + 1 + rowAt + 1 + cellAt, json.content![r]!.content![c]!)));
  });
  return DecorationSet.create(doc, found);
}
