import type { Element } from "domhandler";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { resolutionPrototype } from "@/lib/templates/oak-doc/resolution-prototype";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { SUBJECT_LINE_KEY } from "@/lib/templates/resolutions/subject-line-key";
import type { AgreementPart } from "@/lib/templates/sections/agreement-attrs-schema";
import { addNote } from "./add-note";
import { agreementBlock } from "./agreement-block";
import type { Block, Converter, Scope } from "./convert-types";
import { AGREEMENT_SLOTS } from "./is-structure-tag";
import { resolutionLine } from "./resolution-line";

const PARTS: Record<string, AgreementPart> = { "agreement.serviceSections": "services", "agreement.feeTable": "fees", "agreement.entityAppendix": "companies" };

// The numbered resolutions as a section with the subject line typed above them, there only when one is, and a section repeated for each resolution (heading and wording); and an
// engagement letter's services, fees or companies as the block an agreement fills. The resolutions are set as the slot is in the Word file.
export function slotBlocks(cx: Converter, slot: Element, scope: Scope): Block[] {
  const tag = sdtPropertyVal(slot, "tag");
  // The controls of the layout inside the slot belong to it.
  for (const one of [slot, ...findDescendants(slot, "w:sdt")]) cx.accounted.add(one);
  const agreement = AGREEMENT_SLOTS.get(tag);
  if (agreement) return [agreementBlock(cx, slot, scope, PARTS[agreement]!)];
  cx.place = "The numbered resolutions";
  if (scope.inCell || scope.repeat) {
    addNote(cx, "missing", "repeat-place", "The numbered resolutions stand inside a table or another list, where a section cannot be.", tag);
    return [];
  }
  const model = resolutionPrototype(slot);
  const base = { rule: scope.rule, repeat: scope.repeat, list: null, breakBefore: false, breakAfter: false, place: cx.place };
  // A section has one rule. With one of its own the subject line cannot come and go as well.
  if (scope.rule) addNote(cx, "missing", "resolutions", "The resolutions print only on a condition, so a subject line typed above the first one has no place.", tag);
  const subject: Block[] = scope.rule ? [] : [{ ...base, rule: { field: SUBJECT_LINE_KEY, operator: "truthy" }, node: resolutionLine(cx, model, "subject") }];
  cx.repeats += 1;
  const repeat = { id: cx.repeats, kind: "resolutions" as const, tag, name: "Resolution" };
  return [...subject, { ...base, repeat, node: resolutionLine(cx, model, "heading") }, { ...base, repeat, node: resolutionLine(cx, model, "wording") }];
}
