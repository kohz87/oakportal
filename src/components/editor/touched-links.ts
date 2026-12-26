import type { Node as ProseNode } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { linkLines } from "./link-lines";

// What a change does to the lines that stand for wording of the library. words: it would change one, or join it with other text, so it must not happen; taking one out whole is fine, also when
// something else comes in its place. looks: the ones that only got another look (all of the text made bold): where each is now, and what it was.
export function touchedLinks(before: ProseNode, tr: Transaction): { words: boolean; looks: { from: number; to: number; was: ProseNode }[] } {
  const looks: { from: number; to: number; was: ProseNode }[] = [];
  // Every place in the line was taken out, not only its two ends: a change of its look takes those too and keeps what is between.
  const isGone = (from: number, to: number) =>
    tr.mapping.mapResult(from, 1).deletedAfter && tr.mapping.mapResult(to, -1).deletedBefore && Array.from({ length: to - from - 1 }, (_, i) => from + 1 + i).every((at) => tr.mapping.mapResult(at).deletedAcross);
  for (const { from, to, node: was } of linkLines(before)) {
    const [start, end] = [tr.mapping.map(from, 1), tr.mapping.map(to, -1)];
    if (start >= end || isGone(from, to)) continue;
    const now = tr.doc.nodeAt(start);
    if (now?.type !== was.type || end !== start + now.nodeSize || now.textContent !== was.textContent) return { words: true, looks: [] };
    if (!now.eq(was)) looks.push({ from: start, to: end, was });
  }
  return { words: false, looks };
}
