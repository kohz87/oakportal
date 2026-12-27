import type { EditorView } from "@tiptap/pm/view";
import { sightBand } from "../sight-band";

const STEP = 12;

// Remembers the first line of the text in sight, under the toolbar, and gives a way to scroll the page so that it stands there again after the sheets got another size. Null when there is nothing to keep: a page at its top stays there.
export function topLine(view: EditorView): (() => void) | null {
  const paper = view.dom.getBoundingClientRect();
  const from = Math.max(sightBand().top, paper.top);
  if (window.scrollY === 0 || paper.height === 0) return null;
  for (let y = from + 2; y < Math.min(window.innerHeight, paper.bottom); y += STEP) {
    const pos = view.posAtCoords({ left: paper.left + paper.width / 2, top: y })?.pos;
    if (pos === undefined) continue;
    const { top, bottom } = view.coordsAtPos(pos);
    // Between two sheets the nearest text lies elsewhere.
    if (bottom < from || top > y + STEP) continue;
    return () => {
      // Nothing to keep in sight while the paper is hidden: its people are shown instead, on a small screen.
      if (pos > view.state.doc.content.size || view.dom.getBoundingClientRect().height === 0) return;
      const moved = view.coordsAtPos(pos).top - top;
      if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: "instant" });
    };
  }
  return null;
}
