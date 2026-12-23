import type { LineHeight } from "@/lib/templates/block-look/block-look-types";
import { roundPoints } from "@/lib/templates/block-look/round-points";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { headingSizes } from "@/lib/templates/letter/heading-sizes";
import { isFontKey } from "@/lib/templates/letter/is-font-key";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { sizeInPoints } from "@/lib/templates/letter/size-in-points";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { WordFormat } from "./convert-types";
import { wordLineHeight } from "./word-line-height";

// The height of the lines of one paragraph where it is not what the page gives it anyway, or null. An empty paragraph is as high as the font and size of its mark, which it has no
// words to carry.
export function paragraphLineHeight(node: TiptapNode, { spacing, mark }: WordFormat, page: PageLetter): LineHeight | null {
  const level = node.type === "heading" ? Number(node.attrs?.level) || 1 : 0;
  const pagePt = level ? (headingSizes(page.sizePt)[level - 1] ?? page.sizePt) : page.sizePt;
  const words = (node.content ?? []).filter((one) => one.type === "text");
  const looks = words.map((one) => one.marks?.find((own) => own.type === "textStyle")?.attrs);
  const pt = words.length > 0 ? Math.max(...looks.map((own) => sizeInPoints(own?.fontSize as string | null) ?? pagePt)) : (mark.pt ?? page.sizePt);
  const named = looks[0]?.fontFamily;
  const font = words.length > 0 ? (isFontKey(named) ? named : page.font) : (mark.font ?? page.font);
  const own = wordLineHeight(spacing, font, pt);
  if (words.length === 0 && own.kind === "times") {
    const height = roundPoints(own.value * pt);
    return Math.abs(height - page.lineHeight * page.sizePt) < 0.06 ? null : { kind: "exact", value: Math.max(0.5, height) };
  }
  if (own.kind === "times") return own.value === page.lineHeight ? null : own;
  // What most paragraphs have is the page's own height, told in times the size of the text.
  return Math.abs(own.value - page.lineHeight * pt) < 0.06 && DOCUMENT_FONTS[font].line * pt <= own.value ? null : own;
}
