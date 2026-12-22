import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { renewPastedSections } from "./renew-pasted-sections";
import { sectionDecorations } from "./section-decorations";

const KEY = new PluginKey("sectionUpkeep");

// Keeps section ids different while editing, and draws the chosen section and the names on references.
export const SectionUpkeep = Extension.create({
  name: "sectionUpkeep",
  addProseMirrorPlugins() {
    return [new Plugin({ key: KEY, appendTransaction: renewPastedSections, props: { decorations: sectionDecorations } })];
  },
});
