import type { EditorView } from "@tiptap/pm/view";

// Remembers where the cursor stands on the screen, or without one in sight the text in the middle, and gives a way to scroll the page back so that it stands there again after the sheets have moved.
export function holdPlace(view: EditorView): () => void {
  const height = window.innerHeight;
  const isSeen = (top: number) => top >= 0 && top <= height;
  const topOf = (pos: number) => view.coordsAtPos(pos).top;
  const paper = view.dom.getBoundingClientRect();
  // A page at its top stays there.
  if (paper.height === 0 || (window.scrollY === 0 && !view.hasFocus())) return () => undefined;
  let pos: number | undefined = view.hasFocus() ? view.state.selection.head : undefined;
  if (pos === undefined || !isSeen(topOf(pos))) pos = view.posAtCoords({ left: paper.left + paper.width / 2, top: height / 2 })?.pos;
  if (pos === undefined) return () => undefined;
  const held = pos;
  const before = topOf(held);
  return () => {
    if (view.dom.getBoundingClientRect().height === 0) return;
    const moved = topOf(held) - before;
    if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: "instant" });
  };
}
