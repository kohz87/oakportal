import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { renewPastedCuts } from "./renew-pasted-cuts";

// Keeps a pasted table that was cut in pieces apart from the one it was copied from, in every editor.
export const CutTableUpkeep = Extension.create({
  name: "cutTableUpkeep",
  addProseMirrorPlugins: () => [new Plugin({ props: { transformPasted: (slice, view) => renewPastedCuts(slice, view.state.doc) } })],
});
