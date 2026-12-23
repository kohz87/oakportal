import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter, WordFormat } from "./convert-types";
import { meetingOf } from "./meeting-of";
import { paragraphLineHeight } from "./paragraph-line-height";
import { paragraphLines } from "./paragraph-lines";
import { settleTabs } from "./settle-tabs";
import { spaceBeside } from "./space-beside";

// The space above and under a heading of the house style (template-page-css.ts), by its level.
const HEADINGS = [[0, 8], [12, 6], [10, 4]] as const;

// The spacing, lines, tab stops and page breaks one paragraph has in Word where they differ from those of its page; its place is settled apart (settle-looks.ts). What it has depends on its neighbours, the paragraph right
// before and right after it. open: the paragraphs whose neighbours only the printing tells (open-meetings.ts); what two of those do to each other is left to it, so each has what it would have alone, and says how it meets another.
export function wordParagraphLook(cx: Converter, node: TiptapNode, format: WordFormat, before: WordFormat | undefined, after: WordFormat | undefined, letter: PageLetter, open: ReadonlySet<WordFormat>): ParagraphLook {
  const { spacing, known } = format;
  const level = node.type === "heading" ? Number(node.attrs?.level) || 1 : 0;
  const [houseBefore, houseAfter] = level ? (HEADINGS[level - 1] ?? HEADINGS[2]) : [0, letter.afterPt];
  const settled = (other: WordFormat | undefined) => (other && open.has(format) && open.has(other) ? undefined : other);
  const [last, next] = [settled(before), settled(after)];
  const { over, under } = paragraphLines(cx, format, last, next);
  const { above, below } = spaceBeside(cx, format, last, next);
  const line = known ? paragraphLineHeight(node, format, letter) : null;
  const pages = ([["next", spacing.keepNext], ["lines", spacing.keepLines], ["loose", spacing.loose]] as const).filter(([, is]) => is).map(([name]) => name);
  return {
    ...(!known || above === houseBefore ? {} : { before: above }),
    ...(over ? { over } : {}),
    ...(!known || below === houseAfter ? {} : { after: below }),
    ...(under ? { under } : {}),
    ...(line ? { line } : {}),
    ...settleTabs(cx, node, format),
    ...(pages.length > 0 ? { pages } : {}),
    ...(open.has(format) ? { meets: meetingOf(cx, format) } : {}),
  };
}
