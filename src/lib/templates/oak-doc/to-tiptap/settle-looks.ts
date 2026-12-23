import { addNote } from "./add-note";
import { agreementLayoutNodes } from "@/lib/templates/agreement/agreement-layout-nodes";
import { roundPoints } from "@/lib/templates/block-look/round-points";
import type { ListLook, ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { DEFAULT_LETTER, type PageLetter } from "@/lib/templates/letter/page-letter";
import { OAK_SIGNATURE, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter, WordFormat } from "./convert-types";
import { fitParagraphLook } from "./fit-paragraph-look";
import { markPlace } from "./mark-place";
import { openMeetings } from "./open-meetings";
import { sectionNeighbours } from "./section-neighbours";
import { settleList } from "./settle-list";
import { wordParagraphLook } from "./word-paragraph-look";

type Neighbour = WordFormat | undefined;
type Placed = { node: TiptapNode; numbered: boolean; list: { left: number; hang: number } | null | undefined };

// Gives every paragraph and heading the spacing, place, lines and tab stops it has in Word, and every list its place, where they differ from those of the page it is on. Changes the blocks it is given.
export function settleLooks(cx: Converter, content: readonly TiptapNode[], page: PageLetter | null): void {
  const letter = page ?? DEFAULT_LETTER;
  const open = openMeetings(cx, content);
  // before and after: what stands at the two ends of the run, when it is one of a section.
  const settle = (run: readonly Placed[], before: Neighbour, after: Neighbour) => {
    const formats = run.map(({ node }) => cx.formats.get(node));
    run.forEach(({ node, list, numbered }, index) => {
      const format = formats[index];
      if (!format) return;
      const { spacing, place } = format;
      const look: ParagraphLook = wordParagraphLook(cx, node, format, index === 0 ? before : formats[index - 1], index === run.length - 1 ? after : formats[index + 1], letter, open);
      if (list) {
        // The list stands where its first line does; one that stands elsewhere is moved from there.
        const left = roundPoints(spacing.left / 20 - list.left);
        if (left !== 0) look.left = left;
        const stands = markPlace(cx, format, letter.sizePt);
        if (stands?.first !== undefined) look.first = stands.first;
        if (stands ? stands.hang !== list.hang : roundPoints(-spacing.first / 20) !== list.hang) {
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
  const walk = (nodes: readonly TiptapNode[], numbered: boolean, before: Neighbour, after: Neighbour): void => {
    let run: Placed[] = [];
    let first = before;
    const ends: { node: TiptapNode; own: ListLook | null; last: TiptapNode | undefined }[] = [];
    const end = (last: Neighbour) => {
      settle(run, first, last);
      for (const { node, own, last: line } of ends.splice(0)) {
        const { after } = (line?.attrs?.look ?? {}) as ParagraphLook;
        if (own || after !== undefined) node.attrs = { ...node.attrs, look: { ...(after === undefined ? {} : { after }), ...own } };
      }
      run = [];
      // What follows the block that ended it has no paragraph before it.
      first = undefined;
    };
    // A list ends with the space of its last line, not with the page's. outer: how far the words around it are moved in.
    const list = (node: TiptapNode, outer: number): TiptapNode | undefined => {
      const own = settleList(cx, node, outer, letter.sizePt);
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
      if (last && !cx.formats.get(last)?.known) last = undefined;
      ends.push({ node, own, last });
      return last;
    };
    for (const node of nodes) {
      if (["paragraph", "heading"].includes(node.type)) run.push({ node, numbered, list: undefined });
      else if (["bulletList", "orderedList"].includes(node.type)) list(node, 0);
      else if (node.type === OAK_SIGNATURE && (node.attrs as SignatureAttrs).place) run.push({ node: (node.attrs as SignatureAttrs).place!.line, numbered, list: undefined });
      else {
        end(undefined);
        for (const row of node.type === "table" ? (node.content ?? []) : []) for (const cell of row.content ?? []) walk(cell.content ?? [], false, undefined, undefined);
        const layout = agreementLayoutNodes(node);
        // The lines of a service follow one another.
        if ((node.attrs?.prints as { part?: string } | undefined)?.part === "services") walk(layout, false, undefined, undefined);
        else for (const inner of layout) for (const own of inner.type === "tableRow" ? (inner.content ?? []).map((cell) => cell.content ?? []) : [[inner]]) walk(own, false, undefined, undefined);
      }
    }
    end(after);
  };
  if (!content.some(isSectionNode)) return walk(content, false, undefined, undefined);
  const around = sectionNeighbours(cx, content);
  content.forEach((node, index) => walk(isSectionNode(node) ? (node.content ?? []) : [node], isSectionNode(node) && node.attrs.numbered, around[index]!.before[0], around[index]!.after[0]));
}
