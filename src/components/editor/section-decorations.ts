import type { EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { OAK_REF } from "@/lib/templates/sections/oak-node-schemas";
import { fieldNames } from "@/lib/templates/own-fields/field-names";
import { headIds } from "@/lib/templates/sections/parts/head-ids";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { drawWording } from "./draw-wording";
import { linkLines } from "./link-lines";
import { pieceRanges } from "./piece-ranges";
import { SECTION_VIEW } from "./section-view";
import { templateNumbers } from "./template-numbers";

const NO_WORDS: ReadonlyMap<string, TiptapNode> = new Map();

// What the editor draws over the stored text: the chosen section and the one under the mouse stand out, each with what is under its heading, one that is off is not on the paper unless it is chosen, one that starts a new page says so, the
// wording of the library stands where its line is, numbered sections show their numbers, and each reference shows its section's number, else its name, or that the section was deleted.
export function sectionDecorations(state: EditorState): DecorationSet {
  const { chosen = null, hot = null, words = NO_WORDS } = SECTION_VIEW.getState(state) ?? {};
  const pieces = pieceRanges(state.doc);
  const fields = fieldNames(state.doc, words);
  const names = new Map(pieces.flatMap(({ attrs }) => (attrs ? [[attrs.id, sectionLabel(attrs.title)] as const] : [])));
  const numbers = templateNumbers(state.doc, words);
  const heads = headIds(pieces.flatMap(({ attrs }) => (attrs ? [attrs] : [])));
  const found = [...numbers.decorations];
  for (const { attrs, from, to } of pieces) {
    if (!attrs) continue;
    const isOff = attrs.use === "off";
    const looks = [heads.get(attrs.id) === chosen ? "tpl-sec-on" : isOff ? "tpl-sec-out" : heads.get(attrs.id) === hot ? "tpl-sec-hot" : "", isOff ? "tpl-sec-off" : "", attrs.pageBreakBefore ? "tpl-sec-page" : ""].filter(Boolean);
    if (looks.length > 0) found.push(Decoration.node(from, to, { class: looks.join(" ") }));
  }
  linkLines(state.doc).forEach(({ name, from, to }, at) => {
    const blocks = numbers.wordings[at] ?? [];
    const key = name + JSON.stringify([words.has(name), blocks, blocks.map((block) => numbers.marks.get(block)?.label), [...fields]]);
    found.push(
      Decoration.node(from, to, { class: "tpl-link-line" }),
      Decoration.widget(
        from,
        () => {
          const box = drawWording(state.schema, blocks, numbers, fields);
          if (!words.has(name)) box.classList.add("tpl-linked-gone");
          return box;
        },
        { key, side: -1, ignoreSelection: true },
      ),
    );
  });
  state.doc.descendants((node, pos) => {
    if (node.type.name !== OAK_REF) return;
    const id = String(node.attrs.sectionId);
    const name = names.get(id);
    const number = numbers.sections.get(id);
    found.push(Decoration.node(pos, pos + node.nodeSize, name === undefined ? { "data-label": "deleted section", class: "tpl-ref-gone" } : number ? { "data-label": number, title: name } : { "data-label": name }));
  });
  return DecorationSet.create(state.doc, found);
}
