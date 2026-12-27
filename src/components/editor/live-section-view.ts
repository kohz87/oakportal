import { isHistoryTransaction } from "@tiptap/pm/history";
import { Plugin } from "@tiptap/pm/state";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { rowOfSection } from "@/lib/live-doc/sections/row-of-section";
import { liveSectionDecorations } from "./live-section-decorations";
import { pieceRanges } from "./piece-ranges";
import { SECTION_VIEW, type SectionView } from "./section-view";

// Which section of a made document is chosen in its list or by the cursor, and which one the mouse is over (section-view.ts); the paper marks both. A cursor put in a section chooses it.
export function liveSectionView(): Plugin<SectionView> {
  return new Plugin<SectionView>({
    key: SECTION_VIEW,
    state: {
      init: () => ({ chosen: null, hot: null, words: new Map() }),
      apply: (tr, was, before, state) => {
        const asked = tr.getMeta(SECTION_VIEW) as Partial<SectionView> | undefined;
        const next: SectionView = { ...was, ...asked };
        const live = state.doc.attrs.live as LiveState | null;
        const isMoved = tr.selectionSet || (tr.docChanged && !state.selection.eq(before.selection));
        if (live && isMoved && asked === undefined && !isHistoryTransaction(tr) && !tr.getMeta("appendedTransaction") && tr.getMeta("liveRead") !== true) {
          const { from, to } = state.selection;
          const pieces = pieceRanges(state.doc);
          const id = pieces.find((one) => from >= one.from && to <= one.to)?.attrs?.id;
          next.chosen = id === undefined ? null : rowOfSection(live, pieces.flatMap(({ attrs }) => (attrs ? [attrs] : [])), id);
        }
        if (next.chosen !== null && !(live && Object.hasOwn(live.sections, next.chosen))) next.chosen = null;
        return next.chosen === was.chosen && next.hot === was.hot ? was : next;
      },
    },
    props: { decorations: liveSectionDecorations },
  });
}
