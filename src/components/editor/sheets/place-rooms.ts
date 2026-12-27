import { Decoration, type EditorView } from "@tiptap/pm/view";
import type { SheetBreak } from "@/lib/templates/sheets/sheet-types";
import { findLetter } from "./find-letter";
import { lettersBefore } from "./letters-before";
import { makeRoom, ROOM } from "./make-room";
import type { OwnRoom } from "./put-own-room";

// Where the room before each page goes in the editor: above a block or a table, between two rows, in a line, or (own) inside a block the editor draws as one piece. name gives each its name, by its place in breaks.
export function placeRooms(view: EditorView, breaks: readonly SheetBreak[], name: (index: number) => string): { rooms: Decoration[]; own: OwnRoom[] } {
  const { doc } = view.state;
  const rooms: Decoration[] = [];
  const own: OwnRoom[] = [];
  const above = (pos: number, size: number, index: number) => rooms.push(Decoration.node(pos, pos + size, { [ROOM]: name(index) }));
  const widget = (pos: number, tag: "span" | "tr", index: number) => rooms.push(Decoration.widget(pos, () => makeRoom(name(index), tag), { key: name(index), side: -1, ignoreSelection: true }));
  breaks.forEach((one, index) => {
    const node = one.at < 0 ? null : doc.nodeAt(one.at);
    if (!node) return;
    const inOwn = (box: OwnRoom["box"], letters = one.letters) => own.push({ name: name(index), box, letters, before: one.before, row: one.row });
    const shown = () => view.nodeDOM(one.at) as Element | null;
    // The line that stands for wording of the library is not seen: the wording is, before it.
    if (shown()?.classList.contains("tpl-link-line")) return inOwn(() => shown()?.previousElementSibling ?? null);
    if (one.before && one.letters === 0) {
      const $at = doc.resolve(one.at);
      const row = one.row ? Array.from({ length: $at.depth }, (_, up) => $at.depth - up).find((depth) => $at.node(depth).type.name === "tableRow") : undefined;
      if (row === undefined) return above(one.at, node.nodeSize, index);
      const table = $at.node(row - 1);
      const rowAt = $at.index(row - 1);
      if (rowAt === 0) return above($at.before(row - 1), table.nodeSize, index);
      const reaches = Array.from({ length: rowAt }, (_, before) => table.child(before)).some((earlier, before) => earlier.children.some((cell) => before + Number(cell.attrs.rowspan ?? 1) > rowAt));
      if (!reaches) return widget($at.before(row), "tr", index);
      // Beside a cell that goes on over more rows an empty row would push every cell under it: the room is made inside the cells.
      $at.node(row).forEach((cell, offset) => cell.firstChild && above($at.start(row) + offset + 1, cell.firstChild.nodeSize, index));
      return;
    }
    const box = shown();
    if (!box) return;
    if (!node.isTextblock) return inOwn(shown);
    const found = findLetter(box, one.letters);
    if (!found) return;
    const inside = "text" in found ? found.text.parentElement! : found.element;
    const field = inside.closest(".oak-field[contenteditable=false]");
    if (field && "text" in found) {
      // Of the value, on the page before.
      const letters = lettersBefore(field, found.text, found.offset);
      if (letters > 0) return inOwn(() => field, letters);
    }
    widget(field ? view.posAtDOM(field, 0) : "text" in found ? view.posAtDOM(found.text, found.offset) : view.posAtDOM(found.element, 0), "span", index);
  });
  return { rooms, own };
}
