import { addNote } from "./add-note";
import { agreementLayoutNodes } from "@/lib/templates/agreement/agreement-layout-nodes";
import { roundPoints } from "@/lib/templates/block-look/round-points";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { DEFAULT_LETTER, type PageLetter } from "@/lib/templates/letter/page-letter";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter } from "./convert-types";
import { fitParagraphLook } from "./fit-paragraph-look";
import { sectionNeighbours } from "./section-neighbours";
import { settleList } from "./settle-list";
import { wordParagraphLook, type Neighbours } from "./word-paragraph-look";

type Placed = { node: TiptapNode; numbered: boolean; list: { left: number; hang: number } | null | undefined };

// Gives every paragraph and heading the spacing, place, lines and tab stops it has in Word, and every list its place, where they differ from those of the page it is on. Changes the blocks it is given.
export function settleLooks(cx: Converter, content: readonly TiptapNode[], page: PageLetter | null): void {
  const letter = page ?? DEFAULT_LETTER;
  // before and after: what can stand at the two ends of the run, when it is one of a section.
  const settle = (run: readonly Placed[], before: Neighbours, after: Neighbours) => {
    const formats = run.map(({ node }) => cx.formats.get(node));
    run.forEach(({ node, list, numbered }, index) => {
      const format = formats[index];
      if (!format) return;
      const { spacing, place } = format;
      const look: ParagraphLook = wordParagraphLook(cx, node, format, index === 0 ? before : [formats[index - 1]], index === run.length - 1 ? after : [formats[index + 1]], letter);
      if (list) {
        // The list stands where its first line does; one that stands elsewhere is moved from there.
        const left = roundPoints(spacing.left / 20 - list.left);
        if (left !== 0) look.left = left;
        if (roundPoints(-spacing.first / 20) !== list.hang) {
          cx.place = place;
          addNote(cx, "changed", "list-place", "The bullet or number of this line does not stand as far before its words as in Word.");
        }
      } else if (list === undefined && !(numbered && node.type === "heading")) {
        // The heading of a numbered section stands beside its number.
        const left = roundPoints(spacing.left / 20);
        // Said even when it is none: text under a number would be moved in with it.
        if (left !== 0 || numbered) look.left = left;
        if (spacing.first !== 0) look.first = roundPoints(spacing.first / 20);
      }
      if (spacing.right !== 0) look.right = roundPoints(spacing.right / 20);
      if (spacing.shaded) {
        cx.place = place;
        addNote(cx, "changed", "shading", "The colour behind this text is gone.");
      }
      // It says so, or a live document would take it for a section somebody emptied, which prints nothing.
      if (format.isRoom) look.room = true;
      const fitted = fitParagraphLook(cx, look, place);
      if (Object.keys(fitted).length > 0) node.attrs = { ...node.attrs, look: fitted };
    });
  };
  const walk = (nodes: readonly TiptapNode[], numbered: boolean, before: Neighbours, after: Neighbours): void => {
    let run: Placed[] = [];
    let first = before;
    const end = (last: Neighbours) => {
      settle(run, first, last);
      run = [];
      // What follows the block that ended it has no paragraph before it.
      first = [undefined];
    };
    // A list ends with the space of its last line, not with the page's. outer: how far the words around it are moved in.
    const list = (node: TiptapNode, outer: number): TiptapNode | undefined => {
      const own = settleList(cx, node, outer);
      const placed = own ? { left: outer + own.left!, hang: own.hang! } : null;
      let last: TiptapNode | undefined;
      for (const item of node.content ?? []) {
        for (const child of item.content ?? []) {
          if (["bulletList", "orderedList"].includes(child.type)) last = list(child, placed?.left ?? outer);
          else {
            run.push({ node: child, numbered, list: placed });
            last = child;
          }
        }
      }
      const format = last && cx.formats.get(last);
      const after = format?.known && roundPoints(format.spacing.after / 20) !== letter.afterPt ? { after: Math.min(400, roundPoints(format.spacing.after / 20)) } : {};
      if (own || Object.keys(after).length > 0) node.attrs = { ...node.attrs, look: { ...after, ...own } };
      return last;
    };
    for (const node of nodes) {
      if (["paragraph", "heading"].includes(node.type)) run.push({ node, numbered, list: undefined });
      else if (["bulletList", "orderedList"].includes(node.type)) list(node, 0);
      else {
        end([undefined]);
        for (const row of node.type === "table" ? (node.content ?? []) : []) for (const cell of row.content ?? []) walk(cell.content ?? [], false, [undefined], [undefined]);
        for (const inner of agreementLayoutNodes(node)) walk(inner.type === "tableRow" ? (inner.content ?? []).flatMap((cell) => cell.content ?? []) : [inner], false, [undefined], [undefined]);
      }
    }
    end(after);
  };
  if (!content.some(isSectionNode)) return walk(content, false, [undefined], [undefined]);
  const around = sectionNeighbours(cx, content);
  content.forEach((node, index) => walk(isSectionNode(node) ? (node.content ?? []) : [node], isSectionNode(node) && node.attrs.numbered, around[index]!.before, around[index]!.after));
}
