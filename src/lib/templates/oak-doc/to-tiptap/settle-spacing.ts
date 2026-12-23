import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { DEFAULT_LETTER, type PageLetter } from "@/lib/templates/letter/page-letter";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import { mostUsed } from "./most-used";
import type { WordSpacing } from "./word-spacing";

// The spacing most paragraphs of the text have, as the page counts it; what differs, in the text or in its tables, goes in the report. A file with all
// its text in tables takes theirs.
export function settleSpacing(cx: Converter, { font, sizePt }: Pick<PageLetter, "font" | "sizePt">): Pick<PageLetter, "lineHeight" | "afterPt"> {
  // Word adds the space above a paragraph to the one under the paragraph before it. The page has one gap, so only their sum counts.
  const keyOf = (one: WordSpacing | null) => (one ? [one.before + one.after, one.line, one.rule].join() : "");
  const basis = cx.spacings.length > 0 ? cx.spacings : cx.cellSpacings;
  const most = mostUsed(basis.map((one) => [keyOf(one), 1, one] as const));
  const others = (all: readonly (WordSpacing | null)[]) => all.filter((one) => keyOf(one) !== keyOf(most ?? null)).length;
  cx.place = "The whole text";
  const other = others(basis);
  if (other > 0) addNote(cx, "changed", "spacing", "Some paragraphs (" + other + " of " + basis.length + ") had other spacing in Word. Every paragraph now has the spacing most of them had.");
  const inTables = basis === cx.cellSpacings ? 0 : others(cx.cellSpacings);
  if (inTables > 0) addNote(cx, "changed", "table-spacing", "Text in tables (" + inTables + " of " + cx.cellSpacings.length + " paragraphs) had other spacing in Word. It now has the spacing of the rest of the text.");
  if (!most) return { lineHeight: DEFAULT_LETTER.lineHeight, afterPt: DEFAULT_LETTER.afterPt };
  const within = (value: number, least: number, highest: number, what: string) => {
    const kept = Math.min(highest, Math.max(least, value));
    if (kept !== value) addNote(cx, "changed", "spacing-limit", what + " was " + value + " in Word. It is " + kept + " now, the nearest Oakportal has.");
    return kept;
  };
  // Word counts a line from the font's own height, or in points; a page counts it from the size of the text.
  const single = DOCUMENT_FONTS[font].line;
  const line = most.rule === "auto" ? (most.line / 240) * single : most.rule === "exact" ? most.line / 20 / sizePt : Math.max(single, most.line / 20 / sizePt);
  return {
    lineHeight: within(Math.round(line * 100) / 100, 0.8, 3, "The height of a line, in times the size of the text,"),
    afterPt: within(Math.round((most.before + most.after) / 2) / 10, 0, 36, "The space between paragraphs, in points,"),
  };
}
