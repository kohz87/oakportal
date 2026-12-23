import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { blockLookOf } from "./block-look-of";
import type { ParagraphLook } from "./block-look-types";

const LISTS = ["bulletList", "orderedList", "listItem"];

// The space and lines between every two paragraphs of a document that say what they do where they meet (look.meets), given its blocks as they print, one after the other: as Word sets them, none between two of one style that
// ask for it, both spaces together in an older file, and one block of lines around neighbours that are alike. Only here is it known which paragraphs are neighbours: a section may come and go or be there for each person. Changes the nodes it is given.
export function settleMeetings(blocks: readonly TiptapNode[]): void {
  // The paragraph at the start or end of a block, and the lists it ends or begins.
  const edge = (block: TiptapNode, side: 0 | -1, around: readonly TiptapNode[] = []): { node: TiptapNode; around: readonly TiptapNode[] } => {
    const inner = LISTS.includes(block.type) ? block.content?.at(side) : undefined;
    return inner ? edge(inner, side, [...around, block]) : { node: block, around };
  };
  const lookOf = (node: TiptapNode): ParagraphLook | null => {
    const own = blockLookOf(node);
    return own?.kind === "paragraph" ? own.look : null;
  };
  const change = (node: TiptapNode, look: object) => {
    const next = Object.entries({ ...(node.attrs?.look as object | undefined), ...look }).filter(([, value]) => value !== undefined);
    node.attrs = { ...node.attrs, look: next.length > 0 ? Object.fromEntries(next) : null };
  };
  const met = new Set<TiptapNode>();
  blocks.forEach((block, index) => {
    const [first, last] = [edge(block, 0), edge(block, -1)];
    for (const { node } of [first, last]) if (lookOf(node)?.meets) met.add(node);
    const next = blocks[index + 1] && edge(blocks[index + 1]!, 0);
    const [one, two] = [lookOf(last.node), next ? lookOf(next.node) : null];
    if (!one?.meets || !two?.meets || !next) return;
    const isAlike = one.meets.style === two.meets.style;
    if (isAlike && one.meets.alike) {
      change(last.node, { after: 0 });
      // The space under a list is that of its last line.
      for (const list of last.around) if (list.type !== "listItem") change(list, { after: 0 });
    }
    if (isAlike && two.meets.alike) change(next.node, { before: 0 });
    else if (two.meets.adds && two.meets.adds.before > 0 && !(isAlike && one.meets.alike)) change(next.node, { before: Math.min(400, two.meets.adds.before + (one.meets.adds?.after ?? 0)) });
    if (one.meets.lines > 0 && one.meets.lines === two.meets.lines) {
      change(last.node, { under: one.meets.between });
      change(next.node, { over: undefined });
    }
  });
  for (const node of met) change(node, { meets: undefined });
}
