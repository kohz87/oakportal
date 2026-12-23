import { Node } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { readLookMarker } from "@/lib/templates/block-look/read-look-marker";
import { LOOK_PROPERTY, lookStyle } from "@/lib/templates/block-look/look-style";
import { layOutTabs } from "@/lib/templates/tabs/lay-out-tabs";
import { OAK_TAB } from "@/lib/templates/tabs/tab-html";

const STYLE = lookStyle({ kind: "tab", look: {} });

// A tab in a line, one piece that can be typed around, copied and removed, in every editor. It reaches to the next stop of its paragraph (lay-out-tabs.ts), which is worked out again whenever the text or the width of
// the page changes, and is never stored.
export const TabNode = Node.create({
  name: OAK_TAB,
  // Read before the number of a clause, which is a box in the line too.
  priority: 1100,
  group: "inline",
  inline: true,
  atom: true,
  selectable: false,
  parseHTML() {
    return [{ tag: "span", priority: 90, getAttrs: (element) => readLookMarker(new RegExp(LOOK_PROPERTY + ":\\s*(tab)\\s*(?:;|$)").exec(element.getAttribute("style") ?? "")?.[1] ?? "") !== null && null }];
  },
  renderHTML() {
    return ["span", { style: STYLE }, "\t"];
  },
  renderText() {
    return "\t";
  },
  addNodeView() {
    return () => {
      const dom = document.createElement("span");
      dom.setAttribute("style", STYLE);
      dom.dataset.oakTab = "";
      dom.contentEditable = "false";
      dom.textContent = "\t";
      // Its width is set by the page, which is no edit.
      return { dom, ignoreMutation: () => true };
    };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        view: (view: EditorView) => {
          const settle = () => {
            if (!view.isDestroyed) layOutTabs(view.dom, false);
          };
          const watcher = new ResizeObserver(settle);
          watcher.observe(view.dom);
          void document.fonts?.ready.then(settle);
          return { update: settle, destroy: () => watcher.disconnect() };
        },
      }),
    ];
  },
});
