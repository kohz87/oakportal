import { Extension } from "@tiptap/core";
import { isHistoryTransaction } from "@tiptap/pm/history";
import { Plugin } from "@tiptap/pm/state";
import { chooseSection } from "./choose-section";
import { linkLines } from "./link-lines";
import { pieceRanges } from "./piece-ranges";
import { pressBelowText } from "./press-below-text";
import { renewPastedSections } from "./renew-pasted-sections";
import { rowOfPiece } from "./row-of-piece";
import { sectionDecorations } from "./section-decorations";
import { SECTION_VIEW, type SectionView } from "./section-view";
import { touchedLinks } from "./touched-links";
import { wrapLoosePieces } from "./wrap-loose-pieces";

export type SectionUpkeepOptions = {
  // Told when somebody tried to change wording that follows the library.
  onLinked: () => void;
};

// Keeps the text of a template and its list of sections the same thing: section ids stay different, whatever prints is in a section, and wording of the library can't be changed here. It also holds what
// is chosen (section-view.ts) and draws it. A click or a key that puts the cursor in a section chooses it.
export const SectionUpkeep = Extension.create<SectionUpkeepOptions>({
  name: "sectionUpkeep",
  addOptions: () => ({ onLinked: () => undefined }),
  addProseMirrorPlugins() {
    const { onLinked } = this.options;
    return [
      new Plugin<SectionView>({
        key: SECTION_VIEW,
        state: {
          init: () => ({ chosen: null, hot: null, words: new Map() }),
          apply: (tr, was, before, state) => {
            const next: SectionView = { ...was, ...(tr.getMeta(SECTION_VIEW) as Partial<SectionView> | undefined) };
            const pieces = pieceRanges(state.doc);
            const isMoved = tr.selectionSet || (tr.docChanged && !state.selection.eq(before.selection));
            if (isMoved && tr.getMeta(SECTION_VIEW) === undefined && !isHistoryTransaction(tr) && !tr.getMeta("appendedTransaction")) {
              const { from, to } = state.selection;
              next.chosen = pieces.find((one) => from >= one.from && to <= one.to)?.attrs?.id ?? null;
              // What stands under a heading is of the heading's row.
              if (next.chosen !== null) next.chosen = rowOfPiece(state.doc, next.chosen);
            }
            if (next.chosen !== null && !pieces.some((one) => one.attrs?.id === next.chosen)) next.chosen = null;
            return next.chosen === was.chosen && next.hot === was.hot && next.words === was.words ? was : next;
          },
        },
        filterTransaction: (tr, state) => {
          if (!tr.docChanged || !touchedLinks(state.doc, tr).words) return true;
          onLinked();
          return false;
        },
        appendTransaction: (transactions, before, after) => {
          if (!transactions.some((tr) => tr.docChanged)) return null;
          const renewed = renewPastedSections(transactions, before, after);
          if (renewed) return renewed;
          const wrapped = wrapLoosePieces(after);
          if (wrapped) return wrapped;
          const [only, ...more] = transactions;
          const looks = more.length === 0 && only ? touchedLinks(before.doc, only).looks : [];
          return looks.length === 0 ? null : looks.reduceRight((tr, { from, to, was }) => tr.replaceWith(from, to, was), after.tr);
        },
        props: {
          decorations: sectionDecorations,
          // Backspace after wording of the library, or Delete before it, takes it out whole, as one piece.
          handleKeyDown: (view, event) => {
            const { selection, doc } = view.state;
            if (!selection.empty || (event.key !== "Backspace" && event.key !== "Delete")) return false;
            const { $from } = selection;
            const back = event.key === "Backspace";
            if ($from.depth === 0 || $from.parentOffset !== (back ? 0 : $from.parent.content.size)) return false;
            const edge = back ? $from.before() : $from.after();
            const line = linkLines(doc).find((one) => (back ? one.to : one.from) === edge);
            if (!line) return false;
            view.dispatch(view.state.tr.delete(line.from, line.to));
            return true;
          },
          handleDOMEvents: {
            click: pressBelowText,
            // The wording of the library takes no cursor, so a click on it chooses its section.
            mousedown: (view, event) => {
              const box = event.target instanceof Element ? event.target.closest(".tpl-linked") : null;
              if (!box) return false;
              const at = view.posAtDOM(box, 0);
              const piece = pieceRanges(view.state.doc).find((one) => at >= one.from && at < one.to);
              event.preventDefault();
              if (piece?.attrs) view.dispatch(chooseSection(view.state, rowOfPiece(view.state.doc, piece.attrs.id)));
              return true;
            },
          },
        },
      }),
    ];
  },
});
