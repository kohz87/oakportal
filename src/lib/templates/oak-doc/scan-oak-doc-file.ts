import { CONDITION_TAG_PREFIX } from "./condition-tag";
import { findDescendants } from "./find-descendants";
import { findPersonFieldSlots } from "./find-person-field-slots";
import { isAgreementTag } from "./is-agreement-tag";
import type { OakDocPersonFieldSlot } from "./person-field-types";
import { listFieldControls, type FieldControl } from "./list-field-controls";
import { openDocxZip } from "./open-docx-zip";
import { parseWordXml } from "./parse-word-xml";
import { pruneDeletedFields } from "./prune-deleted-fields";
import { readConditionDefinitions } from "./read-condition-definitions";
import { readDocxParts } from "./read-docx-parts";
import { readZipPart } from "./read-zip-part";
import { refuseEmbeddedPages } from "./refuse-embedded-pages";
import { sdtPropertyVal } from "./sdt-property-val";
import { unsupportedLabel } from "./unsupported-label";

export type OakDocFileScan = {
  // Every control tag in the document, headers and footers, each once.
  controlTags: string[];
  // The field manifest, as Oakcloud derives it: the control tags that are fields, repeating sections or signatures (not condition
  // blocks, partials, agreement slots or the resolution slot), plus the fields the conditions test.
  fieldTags: string[];
  // Every place a field is printed, with how and on what conditions. A field deleted in the editor is no place: it is cleared before filling.
  controls: FieldControl[];
  // The control tags that need more than the company's data: ones Oakportal cannot fill yet (partials) and an engagement letter's
  // agreement slots (they need an agreement). describeUnsupportedOakDocTags says which are the former.
  unsupportedTags: string[];
  // The per-person questions ("item.<key>" controls) and the repeating section each sits in.
  personFields: OakDocPersonFieldSlot[];
};

// One read of a Word file for everything the app wants to know about its fields. Throws (plain English) when it is not a Word file,
// is too large to read safely, or has another page embedded in it.
export async function scanOakDocFile(bytes: Uint8Array): Promise<OakDocFileScan> {
  const zip = await openDocxZip(bytes);
  if (!zip.file("word/document.xml")) throw new Error("Not a Word file.");
  await refuseEmbeddedPages(zip);
  const tags = new Set<string>();
  const slots = new Map<string, OakDocPersonFieldSlot>();
  const controls: FieldControl[] = [];
  const definitions = readConditionDefinitions(await readZipPart(zip, "docProps/custom.xml"));
  for (const name of readDocxParts(zip)) {
    const { doc } = parseWordXml((await readZipPart(zip, name)) ?? "");
    for (const slot of findPersonFieldSlots(doc)) slots.set(slot.section + "|" + slot.key, slot);
    for (const sdt of findDescendants(doc, "w:sdt")) {
      const tag = sdtPropertyVal(sdt, "tag");
      if (tag) tags.add(tag);
    }
    pruneDeletedFields(doc);
    controls.push(...listFieldControls(doc, definitions));
  }
  const controlTags = [...tags].sort();
  const conditions = [...definitions.values()].map((condition) => condition.field);
  const isSlot = (tag: string) => tag === "resolution.items" || tag.startsWith(CONDITION_TAG_PREFIX) || tag.startsWith("oakdoc.partial:") || /^@?agreement\.(serviceSections|feeTable|entityAppendix|service\.item:)/.test(tag);
  return {
    controlTags,
    controls,
    fieldTags: [...new Set([...controlTags.filter((tag) => !isSlot(tag)), ...conditions])].sort(),
    unsupportedTags: controlTags.filter((tag) => unsupportedLabel(tag) !== null || isAgreementTag(tag)),
    personFields: [...slots.values()],
  };
}
