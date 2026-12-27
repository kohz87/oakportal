import { fieldLink } from "./field-link";
import type { TiptapMark, TiptapNode } from "./tiptap-types";

const TOKEN = /\{\{[^{}\n]*\}\}/g;

// A text with every {{field}} in one piece again. Its letters may stand in several pieces, one of them bold or taken for a web address ("company.name" looks like one), and then nothing could fill it in and the braces
// printed. It gets the look of its name, and no such link; one that somebody gave it stays (field-link.ts). The same object when nothing was wrong.
export function wholeTokens<T extends TiptapNode>(node: T): T {
  if (!node.content?.length) return node;
  const marksOf = (one: TiptapNode) => JSON.stringify(one.marks ?? []);
  const linkOf = (one: TiptapNode) => one.marks?.find(({ type }) => type === "link");
  const joined = (run: readonly TiptapNode[]): readonly TiptapNode[] => {
    const text = run.map((one) => one.text ?? "").join("");
    const starts = run.map((_, i) => run.slice(0, i).reduce((sum, one) => sum + (one.text?.length ?? 0), 0));
    const at = (place: number) => starts.findLastIndex((start) => start <= place);
    const wrong = [...text.matchAll(TOKEN)].flatMap(({ 0: token, index: from }) => {
      const name = token.slice(2, -2).trim();
      const [first, last, named] = [at(from), at(from + token.length - 1), at(from + Math.max(2, token.search(/[^{\s]/)))];
      const look = run[named]!;
      const isSplit = first !== last;
      const pieces = [look, ...run.slice(first, last + 1)].map((one) => ({ words: isSplit ? one.text! : token, link: linkOf(one) }));
      const link = fieldLink(pieces, name, ({ attrs }: TiptapMark) => attrs?.href);
      const marks = [...(look.marks ?? []).filter(({ type }) => type !== "link"), ...(link ? [link] : [])];
      return isSplit || (!link && linkOf(look)) ? [{ from, to: from + token.length, piece: { ...look, text: token, marks } }] : [];
    });
    if (wrong.length === 0) return run;
    const between = (from: number, to: number) => run.flatMap((one, i) => {
      const words = (one.text ?? "").slice(Math.max(0, from - starts[i]!), Math.max(0, to - starts[i]!));
      return words ? [{ ...one, text: words }] : [];
    });
    const all = [...wrong.flatMap(({ from, piece }, i) => [...between(wrong[i - 1]?.to ?? 0, from), piece]), ...between(wrong.at(-1)!.to, text.length)];
    return all.reduce<TiptapNode[]>((out, one) => {
      const before = out.at(-1);
      if (before && marksOf(before) === marksOf(one)) return [...out.slice(0, -1), { ...before, text: before.text! + one.text! }];
      const { marks, ...plain } = one;
      return [...out, marks?.length ? one : plain];
    }, []);
  };
  const out: TiptapNode[] = [];
  for (let i = 0; i < node.content.length; ) {
    let end = i;
    while (node.content[end]?.type === "text") end++;
    out.push(...(end > i ? joined(node.content.slice(i, end)) : [wholeTokens(node.content[i]!)]));
    i = Math.max(end, i + 1);
  }
  return out.length === node.content.length && out.every((one, i) => one === node.content![i]) ? node : { ...node, content: out };
}
