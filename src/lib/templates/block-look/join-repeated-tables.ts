import type { TiptapNode } from "@/lib/templates/tiptap-types";

// A block as it prints. owner: whose copy of a repeated section it stands in, null for one that is nobody's. of: which block of the template it was made from, so that two copies of one have the same.
export type OwnedBlock = { node: TiptapNode; owner: unknown; of: unknown };

// Marks the tables made in the editor that print as more rows of the table right above them (attrs.goesOn, cut-table-goes-on.ts), as one cut from a Word file does (look.cut): the copies of one table for the next person,
// and a table of one row for each person with a head of one row over it and a total of one row under it. Only with as many columns, and never over words between them. Changes the nodes it is given.
export function joinRepeatedTables(blocks: readonly OwnedBlock[]): void {
  const isPlain = ({ type, attrs }: TiptapNode) => type === "table" && attrs?.look == null;
  const columns = ({ content }: TiptapNode) => (content?.[0]?.content ?? []).reduce((sum, cell) => sum + (Number(cell.attrs?.colspan) || 1), 0);
  blocks.forEach((block, at) => {
    const above = blocks[at - 1];
    if (!above || !isPlain(block.node) || !isPlain(above.node) || above.owner === block.owner || columns(above.node) !== columns(block.node)) return;
    const joins = above.owner !== null && block.owner !== null ? above.of === block.of : [above, block].every(({ node }) => node.content?.length === 1);
    if (joins) block.node.attrs = { ...block.node.attrs, goesOn: true };
  });
}
