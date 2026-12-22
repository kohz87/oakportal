import type { Element } from "domhandler";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Block, Converter, Scope } from "./convert-types";
import { AGREEMENT_SLOTS } from "./is-structure-tag";

const WHAT: Record<string, string> = { "agreement.serviceSections": "services", "agreement.feeTable": "fees", "agreement.entityAppendix": "companies" };

// The numbered resolutions as a section repeated for each resolution (heading and wording), and an engagement letter's services, fees or
// companies as a field on its own line that holds their place.
export function slotBlocks(cx: Converter, slot: Element, scope: Scope): Block[] {
  const tag = sdtPropertyVal(slot, "tag");
  // The controls of the layout inside the slot belong to it.
  for (const one of [slot, ...findDescendants(slot, "w:sdt")]) cx.accounted.add(one);
  const base = { rule: scope.rule, repeat: scope.repeat, list: null, breakBefore: false, breakAfter: false };
  const line = (type: string, text: string, attrs?: TiptapNode["attrs"]): TiptapNode => ({ type, ...(attrs ? { attrs } : {}), content: [{ type: "text", text }] });
  const agreement = AGREEMENT_SLOTS.get(tag);
  if (agreement) {
    cx.place = "The agreement's " + WHAT[agreement];
    addNote(cx, "missing", "agreement-block", "The agreement's " + WHAT[agreement] + " are not printed by an Oakportal template yet. A blank field holds their place.", tag);
    return [{ ...base, node: line("paragraph", "{{" + agreement + "}}"), place: cx.place }];
  }
  cx.place = "The numbered resolutions";
  if (scope.inCell || scope.repeat) {
    addNote(cx, "missing", "repeat-place", "The numbered resolutions stand inside a table or another list, where a section cannot be.", tag);
    return [];
  }
  addNote(cx, "changed", "resolutions", "The resolutions are a section repeated for each one, with a heading and wording. A subject line typed above the first one has no place in it.", tag);
  cx.repeats += 1;
  const repeat = { id: cx.repeats, kind: "resolutions" as const, tag, name: "Resolution" };
  return [
    { ...base, repeat, node: line("heading", "{{resolution.heading}}", { level: 3 }), place: cx.place },
    { ...base, repeat, node: line("paragraph", "{{resolution.wording}}", { textAlign: "justify" }), place: cx.place },
  ];
}
