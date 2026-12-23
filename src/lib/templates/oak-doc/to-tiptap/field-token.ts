import type { Element } from "domhandler";
import { PERSON_DETAIL_NAMES } from "@/lib/templates/company-answers/person-detail-names";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { isListFieldTag } from "@/lib/templates/oak-doc/is-list-field-tag";
import { readTitleOptions } from "@/lib/templates/oak-doc/read-title-options";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import { fieldKeySchema } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { addNote } from "./add-note";
import type { Converter, Scope } from "./convert-types";
import { convertedKey } from "./converted-key";

const SAMPLE_DATE = "2026-12-01";

// The {{key}} text a Word field becomes, written down with whatever about it needs a look; null when its name cannot be a key.
export function fieldToken(cx: Converter, sdt: Element, scope: Scope): string | null {
  const tag = sdtPropertyVal(sdt, "tag");
  const place = cx.layout?.get(tag);
  const key = place ?? convertedKey(tag, scope.officer);
  const label = "“" + ruleFieldLabel(key) + "”";
  cx.accounted.add(sdt);
  if (!fieldKeySchema.safeParse(key).success) {
    addNote(cx, "missing", "field-name", "The field " + label + " has a name Oakportal cannot use. Its sample text stands in its place.", tag);
    return null;
  }
  const head = key.split(".")[0] ?? key;
  const inList = scope.repeat !== null && REPEAT_ITEM_NAMES[scope.repeat.kind].includes(head);
  const list = inList ? scope.repeat!.tag : scope.officer && tag.startsWith("officer.") ? scope.officer.tag : null;
  const id = tag + "|" + (list ?? "");
  const used = cx.fields.get(id);
  cx.fields.set(id, { tag, key, list, count: (used?.count ?? 0) + 1 });

  const options = readTitleOptions(sdtPropertyVal(sdt, "alias"));
  const pattern = childNamed(childNamed(childNamed(sdt, "w:sdtPr"), "w:date"), "w:dateFormat")?.attribs["w:val"] ?? options.dateFormat;
  if (options.textCase) addNote(cx, "changed", "text-case", label + " printed in " + (options.textCase === "upper" ? "capitals" : "title case") + ". It now prints as it is typed or recorded.", tag);
  if (pattern && pattern !== "d MMM yyyy") addNote(cx, "changed", "date-format", label + " printed like " + (formatPatternDate(SAMPLE_DATE, pattern) ?? "Word wrote it") + ". It now prints like " + formatPatternDate(SAMPLE_DATE) + ".", tag);
  if (!list && !place) {
    if (isListFieldTag(tag)) addNote(cx, "missing", "person-outside-list", label + " is about one person of a list, but stands outside that list.", tag);
    else if (isCompanyDerivedKey(key) && !PLACEHOLDER_CATALOGUE.some((entry) => entry.key === key)) addNote(cx, "missing", "no-source", label + " is not in Oakportal's records, so it stays blank.", tag);
    else if (tag === "system.preparerName" || tag === "system.generatedBy") addNote(cx, "changed", "preparer-name", label + " prints the name of whoever makes the document, unless something else is typed.", tag);
    else if (tag.startsWith("system.") && key === tag) addNote(cx, "changed", "asked-now", label + " filled itself in Word. It is a question now.", tag);
    else if (tag.startsWith("agreement.")) addNote(cx, "changed", "agreement-field", label + " comes from the agreement. In a document made without one it is a question.", tag);
  }
  const detail = /^selected(?:Contact|Director|Shareholder)\.(.+)$/.exec(key)?.[1] ?? (list && scope.officer && !inList ? key.slice(scope.officer.base.length + 1) : null);
  if (detail !== null && !(PERSON_DETAIL_NAMES as readonly string[]).includes(detail)) addNote(cx, "changed", "asked-now", label + " is not filled by picking the person. It is a question of its own now.", tag);
  return "{{" + key + "}}";
}
