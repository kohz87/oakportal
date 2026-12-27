import { Decoration, type EditorView } from "@tiptap/pm/view";
import type { SheetCut } from "@/lib/templates/sheets/sheet-types";
import { findJoinedTables } from "../find-joined-tables";
import { findLetter } from "./find-letter";
import { lettersBefore } from "./letters-before";
import type { OwnCut } from "./put-own-cut";

const FIELD = ".oak-field[contenteditable=false]";

// Where a word too long for its place may break in the editor, so that its lines and its table are those of the PDF: drawn over the text, or (own) put inside what the editor draws as one piece.
export function placeCuts(view: EditorView, cuts: readonly SheetCut[], name: string): { marks: Decoration[]; own: OwnCut[] } {
  const { doc } = view.state;
  const joined = cuts.some((cut) => "cell" in cut) ? findJoinedTables(doc) : null;
  const marks: Decoration[] = [];
  const own: OwnCut[] = [];
  const widened = new Set<number>();
  const mark = (from: number, to: number, look: string) => from < to && marks.push(Decoration.inline(from, to, { class: look }, { key: look }));
  cuts.forEach((cut, index) => {
    const node = doc.nodeAt(cut.at);
    const shown = () => view.nodeDOM(cut.at) as Element | null;
    const box = shown();
    if (!node || !box) return;
    const inOwn = (place: OwnCut["box"], one: SheetCut = cut) => own.push({ name: name + "-" + index, box: place, cut: one });
    if (box.classList.contains("tpl-link-line")) return inOwn(() => shown()?.previousElementSibling ?? null);
    if ("bare" in cut) return void marks.push(Decoration.node(cut.at, cut.at + node.nodeSize, { class: "oak-bare" }, { key: "bare" }));
    if ("cell" in cut) {
      const $at = doc.resolve(cut.at);
      const depth = Array.from({ length: $at.depth }, (_, up) => $at.depth - up).find((one) => $at.node(one).type.name === "table");
      // The table, its row, its cell. Another table finds its columns by itself.
      if (depth === undefined) return;
      const table = $at.before(depth);
      if (($at.node(depth).attrs.look as { cut?: number } | null)?.cut === undefined && !joined?.above.has(table) && !joined?.below.has(table)) return;
      const wide = (at: number, name: string, px: number) => marks.push(Decoration.node($at.before(at), $at.after(at), { class: name, style: "--" + name + ":" + px + "px" }, { key: name + px }));
      wide(depth + 2, "oak-col", cut.cell);
      if (!widened.has(table)) wide(depth, "oak-cols", cut.wide);
      widened.add(table);
      return;
    }
    if ("width" in cut) {
      const $at = doc.resolve(cut.at);
      const depth = Array.from({ length: $at.depth }, (_, up) => $at.depth - up).find((one) => $at.node(one).type.name === "table");
      if (depth !== undefined) marks.push(Decoration.node($at.before(depth), $at.after(depth), { style: "width:" + cut.width }, { key: cut.width }));
      else inOwn(shown);
      return;
    }
    if (!node.isTextblock) return inOwn(shown);
    const [first, last] = [findLetter(box, cut.from), findLetter(box, cut.to - 1)];
    // The name of a field, which the style sheet draws, can't be parted.
    if (!first || !last || !("text" in first) || !("text" in last)) return;
    const [start, end] = [first, last].map(({ text }) => text.parentElement!.closest(FIELD));
    if (start && start === end) {
      const from = lettersBefore(start, first.text, first.offset);
      return inOwn(() => start, { ...cut, from, to: from + cut.to - cut.from });
    }
    const from = start ? view.posAtDOM(start, 0) : view.posAtDOM(first.text, first.offset);
    const to = end ? view.posAtDOM(end, 0) + 1 : view.posAtDOM(last.text, last.offset + 1);
    const whole = first.text === last.text;
    if (whole) return mark(from, to, (cut.inside ? "oak-piece-in" : "") + (cut.end ? " oak-piece" : ""));
    if (cut.inside) mark(from, to, "oak-piece-in");
    if (cut.end) mark(to - 1, to, "oak-piece");
  });
  return { marks, own };
}
