import { CONDITION_TAG_PREFIX } from "./condition-tag";
import { findDescendants } from "./find-descendants";
import { openDocxZip } from "./open-docx-zip";
import { parseWordXml } from "./parse-word-xml";
import { readConditionDefinitions } from "./read-condition-definitions";
import { readDocxParts } from "./read-docx-parts";
import { readZipPart } from "./read-zip-part";
import { sdtPropertyVal } from "./sdt-property-val";
import { unsupportedLabel } from "./unsupported-label";

export type OakDocFileScan = {
  // Every control tag in the document, headers and footers, each once.
  controlTags: string[];
  // The field manifest, as Oakcloud derives it: the control tags that are fields, repeating sections or signatures (not condition
  // blocks, partials, agreement slots or the resolution slot), plus the fields the conditions test.
  fieldTags: string[];
  // The control tags Oakportal cannot fill yet (partials, agreement slots, per-person fields).
  unsupportedTags: string[];
};

// One read of a Word file for everything the app wants to know about its fields. Throws (plain English) when it is not a Word file,
// or is too large to read safely.
export async function scanOakDocFile(bytes: Uint8Array): Promise<OakDocFileScan> {
  const zip = await openDocxZip(bytes);
  if (!zip.file("word/document.xml")) throw new Error("Not a Word file.");
  const tags = new Set<string>();
  for (const name of readDocxParts(zip)) {
    const { doc } = parseWordXml((await readZipPart(zip, name)) ?? "");
    for (const sdt of findDescendants(doc, "w:sdt")) {
      const tag = sdtPropertyVal(sdt, "tag");
      if (tag) tags.add(tag);
    }
  }
  const controlTags = [...tags].sort();
  const conditions = [...readConditionDefinitions(await readZipPart(zip, "docProps/custom.xml")).values()].map((condition) => condition.field);
  const slots = (tag: string) => tag === "resolution.items" || tag.startsWith(CONDITION_TAG_PREFIX) || tag.startsWith("oakdoc.partial:") || /^@?agreement\.(serviceSections|feeTable|entityAppendix|service\.item:)/.test(tag);
  return {
    controlTags,
    fieldTags: [...new Set([...controlTags.filter((tag) => !slots(tag)), ...conditions])].sort(),
    unsupportedTags: controlTags.filter((tag) => unsupportedLabel(tag) !== null),
  };
}
