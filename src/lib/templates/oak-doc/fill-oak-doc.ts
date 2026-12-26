import { ValidationError } from "@/lib/errors";
import { SCOPE_STAND_IN_START } from "@/lib/templates/agreement/scope-stand-in-start";
import { cleanWordTables } from "./clean-word-tables";
import { composeResolutions } from "./compose-resolutions";
import { fillAgreementSlots } from "./fill-agreement-slots";
import { isItemFieldTag } from "./is-item-field-tag";
import { moveEdgeText } from "./move-edge-text";
import { openDocxZip } from "./open-docx-zip";
import type { OakDocFill, OakDocFillResult } from "./oak-doc-types";
import { parseWordXml } from "./parse-word-xml";
import { pruneDeletedFields } from "./prune-deleted-fields";
import { readConditionDefinitions } from "./read-condition-definitions";
import { readDocxParts } from "./read-docx-parts";
import { readZipPart } from "./read-zip-part";
import { resolveConditions } from "./resolve-conditions";
import { resolveRepeaters } from "./resolve-repeaters";
import { resolveScalarFields } from "./resolve-scalar-fields";
import { serialiseWordXml } from "./serialise-word-xml";
import { UndecidedConditionError } from "./undecided-condition-error";

// Fills an Oakcloud Word template the way Oakcloud does, in the same order: an engagement letter's services, fees and companies slots
// filled from its agreement, deleted fields cleared and edge text moved out, numbered
// resolutions composed, conditions on company fields, repeating sections (with the conditions on each item's own fields), leftover item
// conditions, then the plain fields. Conditions, sections and fields work in the document, headers and footers alike. A last pass keeps
// the tables valid for Word. Returns the filled file, the field tags that had no value (their controls keep their placeholder text), and
// the section fields Oakportal holds no record of (printed blank). Throws a plain-English error when a condition tests a field
// Oakportal has no data for, or when a scope of work that cannot print is still there once the conditions are decided.
export async function fillOakDoc(bytes: Uint8Array, fill: OakDocFill): Promise<OakDocFillResult> {
  const zip = await openDocxZip(bytes);
  const definitions = readConditionDefinitions(await readZipPart(zip, "docProps/custom.xml"));
  const unresolved = new Set<string>();
  const blanked = new Set<string>();
  for (const name of readDocxParts(zip)) {
    const part = parseWordXml((await readZipPart(zip, name)) ?? "");
    fillAgreementSlots(part.doc, fill.agreement);
    pruneDeletedFields(part.doc);
    moveEdgeText(part.doc);
    if (name === "word/document.xml") composeResolutions(part.doc, fill.values["resolution.items"] ?? "");
    const bad = resolveConditions(part.doc, definitions, { ...fill.values, ...fill.conditionValues }, { defer: isItemFieldTag });
    if (bad.length > 0) throw new UndecidedConditionError(bad);
    for (const tag of resolveRepeaters(part.doc, fill.items, definitions)) blanked.add(tag);
    resolveConditions(part.doc, definitions, {}, { blank: isItemFieldTag });
    for (const tag of resolveScalarFields(part.doc, fill.values, fill.dates)) unresolved.add(tag);
    cleanWordTables(part.doc);
    const xml = serialiseWordXml(part);
    if (fill.agreement?.scopeRefusal && xml.includes(SCOPE_STAND_IN_START)) throw new ValidationError(fill.agreement.scopeRefusal);
    zip.file(name, xml);
  }
  const out = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return { bytes: out, unresolvedTags: [...unresolved].sort(), blankedTags: [...blanked].sort() };
}
