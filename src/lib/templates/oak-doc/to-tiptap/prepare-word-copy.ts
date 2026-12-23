import type { Element } from "domhandler";
import { CONDITION_TAG_PREFIX } from "@/lib/templates/oak-doc/condition-tag";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { moveEdgeText } from "@/lib/templates/oak-doc/move-edge-text";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { pruneDeletedFields } from "@/lib/templates/oak-doc/prune-deleted-fields";
import { readConditionDefinitions } from "@/lib/templates/oak-doc/read-condition-definitions";
import { readDocxParts } from "@/lib/templates/oak-doc/read-docx-parts";
import { readTitleOptions } from "@/lib/templates/oak-doc/read-title-options";
import { readZipPart } from "@/lib/templates/oak-doc/read-zip-part";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { serialiseWordXml } from "@/lib/templates/oak-doc/serialise-word-xml";
import { setTextValue } from "@/lib/templates/oak-doc/set-text-value";
import { isMarkerText } from "./is-marker-text";
import { isStructureTag } from "./is-structure-tag";
import { signLineParagraph } from "./sign-line-paragraph";
import { signaturePurposeOf } from "./signature-purpose-of";

// An agreement slot, or a piece of the layout in one: filling it writes over what it shows.
const SLOT = /^@?agreement\.(serviceSections|feeTable|entityAppendix)/;

// dated: the fields that print a date in a pattern of their own somewhere.
export type WordCopy = { bytes: Uint8Array; tags: string[]; dated: string[]; conditions: OakDocCondition[] };

// A copy of the Word file for comparing words, never kept: without its headers and footers, with {{tag}} as the sample text of every field
// (so a blank reads the same in both documents), and with nothing where a
// signature marker only shows itself; with signLines a line to sign on stays, for comparing prints. The agreement's slots keep their layout. Also the fields it needs answers for and the conditions its text uses.
export async function prepareWordCopy(source: Uint8Array, signLines = false): Promise<WordCopy> {
  const zip = await openDocxZip(source);
  const definitions = readConditionDefinitions(await readZipPart(zip, "docProps/custom.xml"));
  const part = parseWordXml((await readZipPart(zip, "word/document.xml")) ?? "");
  pruneDeletedFields(part.doc);
  moveEdgeText(part.doc);
  const tags = new Set<string>();
  const dated = new Set<string>();
  const conditions = new Map<string, OakDocCondition>();
  for (const sdt of findDescendants(part.doc, "w:sdt")) {
    const tag = sdtPropertyVal(sdt, "tag");
    if (tag) tags.add(tag);
    if (childNamed(childNamed(childNamed(sdt, "w:sdtPr"), "w:date"), "w:dateFormat") || readTitleOptions(sdtPropertyVal(sdt, "alias")).dateFormat) dated.add(tag);
    const condition = tag.startsWith(CONDITION_TAG_PREFIX) ? definitions.get(tag.slice(CONDITION_TAG_PREFIX.length)) : undefined;
    if (condition) {
      conditions.set(tag, condition);
      tags.add(condition.field);
    }
    if (signaturePurposeOf(tag) && isMarkerText(elementText(sdt)) && !(signLines && signLineParagraph(sdt))) for (const text of findDescendants(sdt, "w:t")) setTextValue(text, "");
    if (isStructureTag(tag) || tag === "resolution.items" || SLOT.test(tag)) continue;
    findDescendants(sdt, "w:t").forEach((text: Element, index) => setTextValue(text, index === 0 ? "{{" + tag + "}}" : ""));
  }
  for (const name of readDocxParts(zip)) if (name !== "word/document.xml") zip.remove(name);
  zip.file("word/document.xml", serialiseWordXml(part));
  return { bytes: await zip.generateAsync({ type: "uint8array" }), tags: [...tags], dated: [...dated], conditions: [...conditions.values()] };
}
