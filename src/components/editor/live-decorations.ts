import type { Node as ProseNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import { deadRefText } from "@/lib/templates/numbering/dead-ref-text";
import { OAK_FIELD, OAK_REF, OAK_SECTION, type FieldAttrs, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { FieldShown } from "./field-node";
import { numberDecorations } from "./number-decorations";
import { textBlockKey } from "./text-block-key";

// What the editor of a live document draws over the text: each field's value or, on amber, its name; the numbers; what each reference points
// to; where a section starts a new page; and a line beside each paragraph that is no longer as it was made (made holds how those read).
export function liveDecorations(doc: ProseNode, made: ReadonlySet<string> | null): DecorationSet {
  const state = doc.attrs.live as LiveState | null;
  if (!state) return DecorationSet.empty;
  const numbers = numberDecorations(doc);
  const found = [...numbers.decorations];
  const titles = new Map<string, string>();
  doc.forEach((node) => void (node.type.name === OAK_SECTION && titles.set(node.attrs.id as string, sectionLabel(node.attrs.title as string))));
  doc.descendants((node, pos, parent, index) => {
    const add = (attrs: Record<string, string>, spec?: FieldShown) => found.push(Decoration.node(pos, pos + node.nodeSize, attrs, spec));
    const type = node.type.name;
    if (type === OAK_FIELD) {
      const field = readLiveField(state, node.attrs as FieldAttrs);
      const blank = !field?.value.trim();
      const label = field?.label ?? String(node.attrs.key);
      const next = parent?.maybeChild(index + 1)?.text ?? "";
      add({ class: blank ? "oak-field oak-field-blank" : "oak-field", title: label }, { fieldText: blank ? label : dropDoubledStop(field!.value, next) });
    } else if (type === OAK_REF) {
      const id = String(node.attrs.sectionId);
      const title = titles.get(id);
      const parked = Object.hasOwn(state.sections, id) ? state.sections[id]!.parked : null;
      if (title === undefined) add({ "data-label": deadRefText(parked?.attrs.title ?? null), class: "tpl-ref-gone" });
      else add({ "data-label": numbers.sections.get(id) ?? title, title });
    } else if (type === OAK_SECTION && (node.attrs as SectionAttrs).pageBreakBefore) add({ class: "tpl-sec-page" });
    else if (node.isTextblock && made && node.content.size > 0 && !made.has(textBlockKey(node))) add({ class: "oak-own" });
  });
  return DecorationSet.create(doc, found);
}
