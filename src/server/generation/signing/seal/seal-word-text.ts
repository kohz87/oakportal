import type { TypedIds } from "@/lib/live-doc/mask-typed-ids";
import { fieldLabel } from "@/lib/labels/field-label";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import type { OakDocFill } from "@/lib/templates/oak-doc/oak-doc-types";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import { sealPart } from "./seal-part";

// The text of a Word file before it is filled, which cannot be shown: the file itself and everything it is filled with. tags: the fields the file prints or decides by; a value
// it does not use is left out, because it leaves with nobody. ids: marks of the ID numbers it prints in full (idNumberMarks), which the fill has masked.
export function sealWordText(input: { sha256: string; tags: readonly string[]; fill: OakDocFill; typedIds: TypedIds; ids: Readonly<Record<string, string>> }): DocumentSeal {
  const { values, dates, conditionValues = {}, idKeys = {}, items, agreement } = input.fill;
  const used = [...new Set(input.tags)];
  return Object.assign(
    sealPart("words", "the wording", input.sha256),
    ...used.filter((tag) => Object.hasOwn(values, tag)).map((tag) => sealPart("value " + tag, PLACEHOLDER_CATALOGUE.find((one) => one.key === tag)?.label ?? fieldLabel(tag), [input.typedIds[tag] ?? values[tag], dates[tag], conditionValues[tag], idKeys[tag], input.ids[idKeys[tag] ?? ""]])),
    ...used.filter((tag) => Object.hasOwn(items, tag)).map((tag) => sealPart("listed " + tag, "who is listed", [items[tag], items[tag]!.map(({ idKey }) => input.ids[idKey ?? ""])])),
    agreement ? sealPart("agreement", "the agreement", agreement) : {},
  ) as DocumentSeal;
}
