import type { Element } from "domhandler";
import { AGREEMENT_PROTOTYPE_TAGS as TAGS } from "@/lib/templates/oak-doc/agreement-prototype-tags";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findControlsTagged } from "@/lib/templates/oak-doc/find-controls-tagged";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { agreementPrintsSchema, type AgreementPrints, type AgreementPart } from "@/lib/templates/sections/agreement-attrs-schema";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import { addNote } from "./add-note";
import { agreementLayoutContext } from "./agreement-layout-context";
import type { Block, Converter, Scope } from "./convert-types";
import { feeLayout } from "./fee-layout";
import { isWordOn } from "./is-word-on";
import { listNodes } from "./list-nodes";
import { serviceModel } from "./service-model";
import { wordBlocks } from "./word-blocks";
import { WORD_ALIGN } from "./word-align";

const WHAT: Record<AgreementPart, string> = { services: "services", fees: "fees", companies: "companies" };

// An engagement letter's services, fees or companies as one block that is filled from the agreement, with the slot's own layout. A layout an
// Oakportal letter cannot print gives way to the standard one, and the report says so.
export function agreementBlock(cx: Converter, slot: Element, scope: Scope, part: AgreementPart): Block {
  cx.place = "The agreement's " + WHAT[part];
  const inner = agreementLayoutContext(cx);
  const standard: AgreementPrints = part === "services" ? { part, newPage: false, align: null } : part === "fees" ? { part, rows: null } : { part, lines: null };
  const read = (): AgreementPrints | null => {
    if (part === "services") {
      const model = childNamed(findDescendants(slot, "w:p")[0], "w:pPr");
      return { part, newPage: isWordOn(childNamed(model, "w:pageBreakBefore")), align: WORD_ALIGN[childNamed(model, "w:jc")?.attribs["w:val"] ?? ""] ?? null, model: serviceModel(inner, slot) };
    }
    if (part === "fees") {
      const rows = feeLayout(inner, slot, scope);
      return rows === "unfit" ? null : rows === "standard" ? { part, rows: null } : { part, ...rows };
    }
    const content = childNamed(slot, "w:sdtContent");
    if (!content || findControlsTagged(content, TAGS.entityName).length === 0) return standard;
    const blocks = wordBlocks(inner, content.children, scope);
    const plain = blocks.every((block) => block.rule === scope.rule && block.repeat === scope.repeat && !block.breakBefore && !block.breakAfter);
    // The numbers of the first company's lines; the others go on from them.
    const before = (blocks.find((block) => block.list?.ordered)?.list?.number ?? 1) - 1;
    return plain ? { part, lines: listNodes(blocks.map(({ node, list }) => ({ node, list: list && { ...list, number: Math.max(1, list.number - before) } }))) } : null;
  };
  const prints = read();
  const fits = prints !== null && agreementPrintsSchema.safeParse(prints).success && !inner.notes.some((note) => note.part === "missing");
  // The wording comes with each agreement, so nobody knows yet whether it has any of these.
  if (fits && prints.part === "services" && prints.model) addNote(cx, "changed", "service-wording", "Links in the scope of work print as plain text, and pictures and rules in it are left out. The Word letter did the same.", sdtPropertyVal(slot, "tag"));
  if (fits) cx.notes.push(...inner.notes);
  else addNote(cx, "missing", "agreement-block", "The agreement's " + WHAT[part] + " stand here in a layout of their own that Oakportal cannot print. They print in the standard layout, without its other wording.", sdtPropertyVal(slot, "tag"));
  return { node: { type: OAK_AGREEMENT, attrs: { prints: fits ? prints : standard } }, rule: scope.rule, repeat: scope.repeat, list: null, breakBefore: false, breakAfter: false, place: cx.place };
}
