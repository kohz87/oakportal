import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as ProseNode } from "@tiptap/pm/model";

const TOKEN = /\{\{[^{}]*\}\}/g;
const KEY = new PluginKey("fieldTokenHighlight");

function decorate(doc: ProseNode): DecorationSet {
  const found: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    for (const match of node.text.matchAll(TOKEN)) {
      const from = pos + (match.index ?? 0);
      found.push(Decoration.inline(from, from + match[0].length, { class: "tpl-token" }));
    }
  });
  return DecorationSet.create(doc, found);
}

// Shows each {{field}} reference as a violet chip while editing, as the mockup does. The stored text is unchanged.
export const FieldTokenHighlight = Extension.create({
  name: "fieldTokenHighlight",
  addProseMirrorPlugins() {
    return [new Plugin({ key: KEY, props: { decorations: (state) => decorate(state.doc) } })];
  },
});
