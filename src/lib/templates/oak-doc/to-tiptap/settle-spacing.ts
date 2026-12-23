import { DEFAULT_LETTER, type PageLetter } from "@/lib/templates/letter/page-letter";
import type { Converter } from "./convert-types";
import { mostUsed } from "./most-used";
import type { WordSpacing } from "./word-spacing";
import { wordLineHeight } from "./word-line-height";

// The spacing most paragraphs of the text have, as the page counts it; the others keep theirs (settle-looks.ts). A file with all its text in tables takes theirs. A height or space
// a page cannot have leaves the page its nearest one, and each paragraph its own.
export function settleSpacing(cx: Converter, { font, sizePt }: Pick<PageLetter, "font" | "sizePt">): Pick<PageLetter, "lineHeight" | "afterPt"> {
  const basis = cx.spacings.length > 0 ? cx.spacings : cx.cellSpacings;
  const most = mostUsed(basis.map((one: WordSpacing | null) => [one ? [one.after, one.line, one.rule].join() : "", 1, one] as const));
  if (!most) return { lineHeight: DEFAULT_LETTER.lineHeight, afterPt: DEFAULT_LETTER.afterPt };
  const within = (value: number, least: number, highest: number) => Math.min(highest, Math.max(least, value));
  const { kind, value } = wordLineHeight(most, font, sizePt);
  return { lineHeight: within(Math.round((kind === "times" ? value : value / sizePt) * 100) / 100, 0.8, 3), afterPt: within(Math.round(most.after / 2) / 10, 0, 36) };
}
