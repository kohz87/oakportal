import { TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { ROOM } from "./make-room";

// An arrow up or down from a line that has the end of its sheet beside it, in the middle of a paragraph: goes to the nearest letter of the line on the other side. The browser itself can't pass a room and goes to the end of the text.
// False where no room is in the way, so that the browser moves as always.
export function stepOverRoom(view: EditorView, way: "up" | "down", extend: boolean): boolean {
  const { $head, $anchor } = view.state.selection;
  if (!$head.parent.isTextblock || (!extend && !view.state.selection.empty)) return false;
  const block = view.nodeDOM($head.before());
  if (!(block instanceof Element)) return false;
  const caret = view.coordsAtPos($head.pos);
  const line = caret.bottom - caret.top;
  const isDown = way === "down";
  // Less than a line between the cursor and the room: no line stands between them.
  const room = [...block.querySelectorAll("span[" + ROOM + "]")].map((one) => one.getBoundingClientRect()).find((one) => Math.abs(isDown ? one.top - caret.bottom : caret.top - one.bottom) < line * 0.9);
  if (!room) return false;
  let best: { pos: number; top: number; off: number } | null = null;
  const end = isDown ? $head.end() : $head.start();
  for (let pos = $head.pos; pos !== end; ) {
    pos += isDown ? 1 : -1;
    const at = view.coordsAtPos(pos, isDown ? 1 : -1);
    if (isDown ? at.top < room.bottom - 1 : at.bottom > room.top + 1) continue;
    if (best && Math.abs(at.top - best.top) > line / 2) break;
    const off = Math.abs(at.left - caret.left);
    if (!best || off < best.off) best = { pos, top: at.top, off };
  }
  if (!best) return false;
  const $to = view.state.doc.resolve(best.pos);
  view.dispatch(view.state.tr.setSelection(TextSelection.between(extend ? $anchor : $to, $to)).scrollIntoView());
  return true;
}
