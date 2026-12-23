import { roundPoints } from "@/lib/templates/block-look/round-points";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Converter, WordFormat } from "./convert-types";
import { paragraphLineHeight } from "./paragraph-line-height";
import { paragraphLines } from "./paragraph-lines";
import { settleTabs } from "./settle-tabs";

// The space above and under a heading of the house style (template-page-css.ts), by its level.
const HEADINGS = [[0, 8], [12, 6], [10, 4]] as const;

// The paragraphs that can stand right before or after one; undefined for something else, such as a table, or nothing. More than one where a section beside it comes and goes or is repeated.
export type Neighbours = readonly (WordFormat | undefined)[];

// The spacing, lines, tab stops and page breaks one paragraph has in Word where they differ from those of its page; its place is settled apart (settle-looks.ts). What it has depends on its neighbours: where they
// can be different ones and it would then look different, the look is that beside the first of them, and the report says so.
export function wordParagraphLook(cx: Converter, node: TiptapNode, format: WordFormat, before: Neighbours, after: Neighbours, letter: PageLetter): ParagraphLook {
  const { spacing, known } = format;
  const level = node.type === "heading" ? Number(node.attrs?.level) || 1 : 0;
  const [houseBefore, houseAfter] = level ? (HEADINGS[level - 1] ?? HEADINGS[2]) : [0, letter.afterPt];
  const apart = (own: WordFormat, other: WordFormat | undefined) => !(own.spacing.contextual && other && other.style === own.style);
  const above = (last: WordFormat | undefined): ParagraphLook => {
    const { over } = paragraphLines(cx, format, last, undefined);
    if (!known) return over ? { over } : {};
    const own = apart(format, last) ? spacing.before : 0;
    // A page puts the larger of two spaces between two paragraphs, as newer files do. For an older one, which adds them, the second has both.
    const more = cx.addsSpaces && last && own > 0 && apart(last, format) ? last.spacing.after : 0;
    const points = roundPoints((own + more) / 20);
    return { ...(points === houseBefore ? {} : { before: points }), ...(over ? { over } : {}) };
  };
  const below = (next: WordFormat | undefined): ParagraphLook => {
    const { under } = paragraphLines(cx, format, undefined, next);
    const points = roundPoints((apart(format, next) ? spacing.after : 0) / 20);
    return { ...(!known || points === houseAfter ? {} : { after: points }), ...(under ? { under } : {}) };
  };
  const settled = (looks: readonly ParagraphLook[]): ParagraphLook => {
    if (new Set(looks.map((look) => JSON.stringify(look))).size > 1) {
      cx.place = format.place;
      addNote(cx, "changed", "section-edge", "The space or line between this paragraph and the next one depends on which sections print. Here it is always that beside the first of them.");
    }
    return looks[0] ?? {};
  };
  const line = known ? paragraphLineHeight(node, format, letter) : null;
  const pages = ([["next", spacing.keepNext], ["lines", spacing.keepLines], ["loose", spacing.loose]] as const).filter(([, is]) => is).map(([name]) => name);
  return { ...settled(before.map(above)), ...settled(after.map(below)), ...(line ? { line } : {}), ...settleTabs(cx, node, format), ...(pages.length > 0 ? { pages } : {}) };
}
