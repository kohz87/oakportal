import { agreementLayoutNodes } from "@/lib/templates/agreement/agreement-layout-nodes";
import { roundPoints } from "@/lib/templates/block-look/round-points";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { DEFAULT_LETTER, type PageLetter } from "@/lib/templates/letter/page-letter";
import { NUMBER_STEP_PT } from "@/lib/templates/numbering/number-styles";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter } from "./convert-types";
import { fitParagraphLook } from "./fit-paragraph-look";
import { paragraphLines } from "./paragraph-lines";
import { paragraphLineHeight } from "./paragraph-line-height";

// The space above and under a heading of the house style (template-page-css.ts), by its level.
const HEADINGS = [[0, 8], [12, 6], [10, 4]] as const;

type Placed = { node: TiptapNode; inList: boolean; numbered: boolean };

// Gives every paragraph and heading the spacing, place and lines it has in Word, where they differ from those of the page it is on. Changes the blocks it is given.
export function settleLooks(cx: Converter, content: readonly TiptapNode[], page: PageLetter | null): void {
  const letter = page ?? DEFAULT_LETTER;
  const settle = (run: readonly Placed[]) => {
    const formats = run.map(({ node }) => cx.formats.get(node));
    run.forEach(({ node, inList, numbered }, index) => {
      const format = formats[index];
      if (!format) return;
      const { spacing, known } = format;
      const [last, next] = [formats[index - 1], formats[index + 1]];
      const look: ParagraphLook = paragraphLines(cx, format, last, next);
      if (known) {
        const level = node.type === "heading" ? Number(node.attrs?.level) || 1 : 0;
        const [houseBefore, houseAfter] = level ? (HEADINGS[level - 1] ?? HEADINGS[2]) : [0, letter.afterPt];
        const apart = (own: typeof format, other: typeof last) => !(own.spacing.contextual && other && other.style === own.style);
        const after = apart(format, next) ? spacing.after : 0;
        const own = apart(format, last) ? spacing.before : 0;
        // A page puts the larger of two spaces between two paragraphs, as newer files do. For an older one, which adds them, the second has both.
        const above = cx.addsSpaces && last && own > 0 && apart(last, format) ? last.spacing.after : 0;
        const before = roundPoints((own + above) / 20);
        if (before !== houseBefore) look.before = before;
        if (roundPoints(after / 20) !== houseAfter) look.after = roundPoints(after / 20);
        const line = paragraphLineHeight(node, format, letter);
        if (line) look.line = line;
      }
      // The place of a list line is its list's. The text under a numbered heading is moved in with it.
      if (!inList && !(numbered && node.type === "heading")) {
        const left = roundPoints(spacing.left / 20);
        if (left !== (numbered ? NUMBER_STEP_PT : 0)) look.left = left;
        if (spacing.first !== 0) look.first = roundPoints(spacing.first / 20);
      }
      if (spacing.right !== 0) look.right = roundPoints(spacing.right / 20);
      // It says so, or a live document would take it for a section somebody emptied, which prints nothing.
      if (format.isRoom && Object.keys(look).length === 0) look.before = 0;
      const fitted = fitParagraphLook(cx, look, format.place);
      if (Object.keys(fitted).length > 0) node.attrs = { ...node.attrs, look: fitted };
    });
  };
  const walk = (nodes: readonly TiptapNode[], numbered: boolean): void => {
    let run: Placed[] = [];
    const end = () => {
      settle(run);
      run = [];
    };
    // A list ends with the space of its last line, not with the page's.
    const list = (node: TiptapNode): TiptapNode | undefined => {
      let last: TiptapNode | undefined;
      for (const item of node.content ?? []) {
        for (const child of item.content ?? []) {
          if (["bulletList", "orderedList"].includes(child.type)) last = list(child);
          else {
            run.push({ node: child, inList: true, numbered });
            last = child;
          }
        }
      }
      const format = last && cx.formats.get(last);
      if (format?.known && roundPoints(format.spacing.after / 20) !== letter.afterPt) node.attrs = { ...node.attrs, look: { after: roundPoints(format.spacing.after / 20) } };
      return last;
    };
    for (const node of nodes) {
      if (["paragraph", "heading"].includes(node.type)) run.push({ node, inList: false, numbered });
      else if (["bulletList", "orderedList"].includes(node.type)) list(node);
      else if (isSectionNode(node)) {
        end();
        walk(node.content ?? [], node.attrs.numbered);
      } else {
        end();
        for (const row of node.type === "table" ? (node.content ?? []) : []) for (const cell of row.content ?? []) walk(cell.content ?? [], false);
        for (const inner of agreementLayoutNodes(node)) walk(inner.type === "tableRow" ? (inner.content ?? []).flatMap((cell) => cell.content ?? []) : [inner], false);
      }
    }
    end();
  };
  walk(content, false);
}
