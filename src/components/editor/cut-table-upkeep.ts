import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { DecorationSet } from "@tiptap/pm/view";
import { cutTableDecorations } from "./cut-table-decorations";
import { renewPastedCuts } from "./renew-pasted-cuts";

const DRAWN = new PluginKey<DecorationSet>("cutTables");

// A table that was cut in pieces, in every editor: drawn as the one table it prints as, and kept apart from a pasted copy of it.
export const CutTableUpkeep = Extension.create({
  name: "cutTableUpkeep",
  addProseMirrorPlugins: () => [
    new Plugin({
      key: DRAWN,
      state: {
        init: (_config, state) => cutTableDecorations(state.doc),
        apply: (tr, old) => (tr.docChanged ? cutTableDecorations(tr.doc) : old),
      },
      props: { decorations: (state) => DRAWN.getState(state), transformPasted: (slice, view) => renewPastedCuts(slice, view.state.doc) },
    }),
  ],
});
