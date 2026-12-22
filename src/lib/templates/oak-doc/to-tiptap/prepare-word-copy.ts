import { Text, type Element } from "domhandler";
import { AGREEMENT_SLOT_TAGS } from "@/lib/templates/oak-doc/agreement-prototype-tags";
import { CONDITION_TAG_PREFIX } from "@/lib/templates/oak-doc/condition-tag";
import { findControlsTagged } from "@/lib/templates/oak-doc/find-controls-tagged";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { moveEdgeText } from "@/lib/templates/oak-doc/move-edge-text";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { pruneDeletedFields } from "@/lib/templates/oak-doc/prune-deleted-fields";
import { readConditionDefinitions } from "@/lib/templates/oak-doc/read-condition-definitions";
import { readDocxParts } from "@/lib/templates/oak-doc/read-docx-parts";
import { readZipPart } from "@/lib/templates/oak-doc/read-zip-part";
import { replaceSlotControl } from "@/lib/templates/oak-doc/replace-slot-control";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { serialiseWordXml } from "@/lib/templates/oak-doc/serialise-word-xml";
import { setTextValue } from "@/lib/templates/oak-doc/set-text-value";
import { wordElement } from "@/lib/templates/oak-doc/word-element";
import { isStructureTag } from "./is-structure-tag";

export type WordCopy = { bytes: Uint8Array; tags: string[]; conditions: OakDocCondition[] };

// A copy of the Word file for comparing words, never kept: without its headers and footers, with {{tag}} as the sample text of every field
// (so a blank reads the same in both documents), and with the agreement's slots as the blank fields the converter leaves for them. Also
// the fields it needs answers for and the conditions its text uses.
export async function prepareWordCopy(source: Uint8Array): Promise<WordCopy> {
  const zip = await openDocxZip(source);
  const definitions = readConditionDefinitions(await readZipPart(zip, "docProps/custom.xml"));
  const part = parseWordXml((await readZipPart(zip, "word/document.xml")) ?? "");
  pruneDeletedFields(part.doc);
  moveEdgeText(part.doc);
  for (const [name, old] of Object.values(AGREEMENT_SLOT_TAGS)) {
    for (const slot of findControlsTagged(part.doc, name, old)) {
      const text = new Text("{{" + name + "}}");
      replaceSlotControl(slot, [wordElement("w:p", {}, [wordElement("w:r", {}, [wordElement("w:t", {}, [text])])])]);
    }
  }
  const tags = new Set<string>();
  const conditions = new Map<string, OakDocCondition>();
  for (const sdt of findDescendants(part.doc, "w:sdt")) {
    const tag = sdtPropertyVal(sdt, "tag");
    if (tag) tags.add(tag);
    const condition = tag.startsWith(CONDITION_TAG_PREFIX) ? definitions.get(tag.slice(CONDITION_TAG_PREFIX.length)) : undefined;
    if (condition) {
      conditions.set(tag, condition);
      tags.add(condition.field);
    }
    if (isStructureTag(tag) || tag === "resolution.items") continue;
    findDescendants(sdt, "w:t").forEach((text: Element, index) => setTextValue(text, index === 0 ? "{{" + tag + "}}" : ""));
  }
  for (const name of readDocxParts(zip)) if (name !== "word/document.xml") zip.remove(name);
  zip.file("word/document.xml", serialiseWordXml(part));
  return { bytes: await zip.generateAsync({ type: "uint8array" }), tags: [...tags], conditions: [...conditions.values()] };
}
