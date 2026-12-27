import type { Node as ProseNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { refTarget } from "@/lib/live-doc/ref-target";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { lacksContact } from "@/lib/live-doc/people/lacks-contact";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { printFieldLook } from "@/lib/templates/field-look/print-field-look";
import { deadRefText } from "@/lib/templates/numbering/dead-ref-text";
import { OAK_FIELD, OAK_REF, OAK_SECTION, OAK_SIGNATURE, type FieldAttrs, type SectionAttrs, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { FieldShown } from "./field-node";
import type { SignatureShown } from "./live-signature-node";
import { liveSignatureLines } from "./live-signature-lines";
import { nodeFieldLook } from "./node-field-look";
import { numberDecorations } from "./number-decorations";
import { textBlockKey } from "./text-block-key";

// What the editor of a live document draws over the text: each field's value on green or, on orange, its name; the lines of each signature block; the numbers; what each reference points
// to; where a section starts a new page; and a line beside each paragraph that is no longer as it was made (made holds how those read).
export function liveDecorations(doc: ProseNode, made: ReadonlySet<string> | null): DecorationSet {
  const state = doc.attrs.live as LiveState | null;
  if (!state) return DecorationSet.empty;
  const numbers = numberDecorations(doc);
  const found = [...numbers.decorations];
  // What a reference names, by the section it was written for: the first copy of a repeated one.
  const targets = new Map<string, { title: string; number?: string }>();
  let section: string | null = null;
  doc.forEach((node) => {
    if (node.type.name !== OAK_SECTION) return;
    const id = refTarget(state, node.attrs.id as string);
    if (!targets.has(id)) targets.set(id, { title: sectionLabel(node.attrs.title as string), number: numbers.sections.get(node.attrs.id as string) });
  });
  doc.descendants((node, pos, parent, index) => {
    if (parent === doc) section = node.type.name === OAK_SECTION ? String(node.attrs.id) : null;
    const add = (attrs: Record<string, string>, spec?: FieldShown | SignatureShown) => found.push(Decoration.node(pos, pos + node.nodeSize, attrs, spec));
    const type = node.type.name;
    if (type === OAK_FIELD) {
      const { key, person } = node.attrs as FieldAttrs;
      const field = readLiveField(state, node.attrs as FieldAttrs);
      const listed = person && (key === "email" || key === "phone") ? state.people[person.list]?.find((one) => one.key === person.key) : undefined;
      // A representative nobody can reach is pointed out here, though the letter may go so.
      const isUnreached = listed !== undefined && lacksContact(person!.list, listed);
      const blank = isUnreached || (!field?.value.trim() && !field?.mayBeBlank);
      const label = field?.label ?? String(node.attrs.key);
      const next = parent?.maybeChild(index + 1)?.text ?? "";
      // A detail that is empty and prints nothing is neither to fill in nor filled in.
      const mark = blank ? " oak-field-blank" : field!.value.trim() ? " oak-field-filled" : "";
      add({ class: "oak-field" + mark, title: isUnreached ? label + ": nothing prints here without one" : label }, { fieldText: blank ? label : printFieldLook(field!.value, nodeFieldLook(node.marks), next) });
    } else if (type === OAK_REF) {
      const id = String(node.attrs.sectionId);
      const target = targets.get(id);
      const known = Object.hasOwn(state.sections, id) ? (state.sections[id]!.pattern ?? state.sections[id]!.parked) : null;
      if (!target) add({ "data-label": deadRefText(known?.attrs.title ?? null), class: "tpl-ref-gone" });
      else add({ "data-label": target.number ?? target.title, title: target.title });
    } else if (type === OAK_SIGNATURE) {
      add({ class: "tpl-sign" }, { signLines: liveSignatureLines(state, section, node.attrs as SignatureAttrs) });
    } else if (type === OAK_SECTION && (node.attrs as SectionAttrs).pageBreakBefore) add({ class: "tpl-sec-page" });
    else if (node.isTextblock && made && node.content.size > 0 && !made.has(textBlockKey(node))) add({ class: "oak-own" });
  });
  return DecorationSet.create(doc, found);
}
