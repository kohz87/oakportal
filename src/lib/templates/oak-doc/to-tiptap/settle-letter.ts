import type { FontKey } from "@/lib/templates/letter/document-fonts";
import { headingSizes } from "@/lib/templates/letter/heading-sizes";
import { ownPageLetter } from "@/lib/templates/letter/own-page-letter";
import { DEFAULT_LETTER, type PageLetter } from "@/lib/templates/letter/page-letter";
import { sizeInPoints } from "@/lib/templates/letter/size-in-points";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter } from "./convert-types";
import { mostUsed } from "./most-used";
import { settleSpacing } from "./settle-spacing";

// Gives the new template the font and size most of its words have, and the spacing most of its paragraphs have; only the words that differ keep
// a mark. Words the Word file says nothing about have the look every template has, and count as such. Changes the blocks it is given. Null when the
// template needs no font of its own.
export function settleLetter(cx: Converter, content: readonly TiptapNode[]): PageLetter | null {
  const words: { node: TiptapNode; heading: number; ink: { color: string } | null; font: FontKey; pt: number }[] = [];
  const sizeOf = (pagePt: number, heading: number) => (heading ? (headingSizes(pagePt)[heading - 1] ?? pagePt) : pagePt);
  const collect = (nodes: readonly TiptapNode[], heading: number): void => {
    for (const node of nodes) {
      if (node.type === "text") {
        const own = node.marks?.find((mark) => mark.type === "textStyle")?.attrs as { fontFamily: FontKey | null; fontSize: string | null; color?: string } | undefined;
        words.push({ node, heading, ink: own?.color ? { color: own.color } : null, font: own?.fontFamily ?? DEFAULT_LETTER.font, pt: sizeInPoints(own?.fontSize) ?? sizeOf(DEFAULT_LETTER.sizePt, heading) });
      } else collect(node.content ?? [], node.type === "heading" ? Number(node.attrs?.level) || 1 : 0);
    }
  };
  collect(content, 0);
  const body = words.some((one) => !one.heading) ? words.filter((one) => !one.heading) : words;
  const most = mostUsed(body.map(({ node, font, pt }) => [font + pt, node.text!.trim().length, { font, sizePt: pt }] as const));
  if (!most) return null;
  const kerns = !cx.defaults || (cx.defaults.kernsFrom !== null && cx.defaults.kernsFrom <= most.sizePt);
  const isJustified = (nodes: readonly TiptapNode[]): boolean => nodes.some((node) => node.attrs?.textAlign === "justify" || isJustified(node.content ?? []));
  // A file since Word 2013 may take one more word into a line, which is measured against a width of its own (lay-out-justified.ts).
  const isOlder = cx.defaults && !cx.squeezes;
  const page: PageLetter = { ...most, ...settleSpacing(cx, most), ...(kerns ? {} : { kerning: false as const }), ...(cx.defaults ? { spaces: "kept" as const } : {}), ...(isOlder ? { lines: "word" as const } : {}), ...(cx.defaults && isJustified(content) ? { justify: cx.squeezes ? ("word2013" as const) : ("word" as const) } : {}) };
  for (const { node, heading, ink, font, pt } of words) {
    const fontFamily = font === page.font ? null : font;
    const fontSize = pt === sizeOf(page.sizePt, heading) ? null : pt + "pt";
    const marks = [...(fontFamily || fontSize || ink ? [{ type: "textStyle", attrs: { fontFamily, fontSize, ...ink } }] : []), ...(node.marks ?? []).filter((mark) => mark.type !== "textStyle")];
    if (marks.length > 0) node.marks = marks;
    else delete node.marks;
  }
  return ownPageLetter(page);
}
