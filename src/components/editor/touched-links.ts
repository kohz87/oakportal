import type { Node as ProseNode } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { linkLines } from "./link-lines";

// What a change does to the lines that stand for wording of the library. words: it would change one, or join it with other text, so it must not happen; taking one out whole is fine. looks: the
// ones that only got another look (all of the text made bold): where each is now, and what it was.
export function touchedLinks(before: ProseNode, tr: Transaction): { words: boolean; looks: { from: number; to: number; was: ProseNode }[] } {
  const looks: { from: number; to: number; was: ProseNode }[] = [];
  for (const { from, to, node: was } of linkLines(before)) {
    const [start, end] = [tr.mapping.map(from, 1), tr.mapping.map(to, -1)];
    if (start >= end) continue;
    const now = tr.doc.nodeAt(start);
    if (now?.type !== was.type || end !== start + now.nodeSize || now.textContent !== was.textContent) return { words: true, looks: [] };
    if (!now.eq(was)) looks.push({ from: start, to: end, was });
  }
  return { words: false, looks };
}
