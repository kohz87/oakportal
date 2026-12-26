import { datePatternCode } from "./date-pattern-code";
import type { Element } from "domhandler";
import { PERSON_DETAIL_NAMES } from "@/lib/templates/company-answers/person-detail-names";
import type { FieldLook } from "@/lib/templates/field-look/field-look-types";
import { isFieldDatePattern } from "@/lib/templates/field-look/is-field-date-pattern";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { isListFieldTag } from "@/lib/templates/oak-doc/is-list-field-tag";
import { readTitleOptions } from "@/lib/templates/oak-doc/read-title-options";
import { wordDatePattern } from "@/lib/templates/oak-doc/word-date-pattern";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import { fieldKeySchema } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { addNote } from "./add-note";
import type { Converter, Scope } from "./convert-types";
import { convertedKey } from "./converted-key";
import { isBlankedPersonField } from "./is-blanked-person-field";
import { isUnknownPersonField } from "./is-unknown-person-field";
import { nearestPersonField } from "./nearest-person-field";

const SAMPLE_DATE = "2026-12-01";
const PLAIN_DATE = "d MMM yyyy";

// The {{key}} text a Word field becomes and how it prints its value, written down with whatever about it needs a look; null when its name cannot be a key. inCapitals: the text it
// stands in is set in capitals. An empty text is a field that is left out.
export function fieldToken(cx: Converter, sdt: Element, scope: Scope, inCapitals = false): { text: string; look: FieldLook | null } | null {
  const tag = sdtPropertyVal(sdt, "tag");
  const place = cx.layout?.get(tag);
  const key = place ?? convertedKey(tag);
  const label = "“" + ruleFieldLabel(key) + "”";
  cx.accounted.add(sdt);
  if (!fieldKeySchema.safeParse(key).success) {
    addNote(cx, "missing", "field-name", "The field " + label + " has a name Oakportal cannot use. Its sample text stands in its place.", tag);
    return null;
  }
  const head = key.split(".")[0] ?? key;
  const inList = scope.repeat !== null && REPEAT_ITEM_NAMES[scope.repeat.kind].includes(head);
  const list = inList ? scope.repeat!.tag : null;
  if (list && !place && isUnknownPersonField(scope.repeat!.kind, key)) {
    const near = nearestPersonField(scope.repeat!.kind, key);
    const people = scope.repeat!.kind === "authorisedRepresentatives" ? "authorised representatives" : scope.repeat!.kind;
    const says = label + " in the list of " + people + " is no detail Oakportal has" + (scope.repeat!.kind === "resolutions" ? ". " : " of a person. ");
    const nearest = near ? " The nearest detail Oakportal has is “" + near.label + "”." : "";
    const detail = people + (near ? ", nearest: " + near.label : "");
    // Word fills it with nothing, so nothing stands there.
    if (isBlankedPersonField(scope.repeat!.kind, key)) {
      addNote(cx, "changed", "person-field-unknown", says + "Word printed nothing there, so it was left out." + nearest, tag, detail);
      return { text: "", look: null };
    }
    addNote(cx, "missing", "person-field-open", says + "It stays blank and has to be filled in each document, as in Word." + nearest, tag, detail);
  }
  const id = tag + "|" + (list ?? "");
  const used = cx.fields.get(id);
  cx.fields.set(id, { tag, key, list, count: (used?.count ?? 0) + 1 });

  const options = readTitleOptions(sdtPropertyVal(sdt, "alias"));
  const pattern = childNamed(childNamed(childNamed(sdt, "w:sdtPr"), "w:date"), "w:dateFormat")?.attribs["w:val"] ?? options.dateFormat;
  const asked = pattern ? wordDatePattern(pattern) : null;
  const date = isFieldDatePattern(asked) && asked !== PLAIN_DATE ? asked : null;
  if (pattern && asked !== PLAIN_DATE && !date && formatPatternDate(SAMPLE_DATE, pattern) !== formatPatternDate(SAMPLE_DATE)) addNote(cx, "changed", "date-format", label + " printed like " + (formatPatternDate(SAMPLE_DATE, pattern) ?? "Word wrote it") + ". It now prints like " + formatPatternDate(SAMPLE_DATE) + ".", tag, datePatternCode(pattern));
  if (!list && !place) {
    if (isListFieldTag(tag)) addNote(cx, "missing", "person-outside-list", label + " is about one person of a list, but stands outside that list.", tag);
    else if (isCompanyDerivedKey(key) && !PLACEHOLDER_CATALOGUE.some((entry) => entry.key === key)) addNote(cx, "missing", "no-source", label + " is not in Oakportal's records, so it stays blank.", tag);
    else if (tag === "system.preparerName" || tag === "system.generatedBy") addNote(cx, "changed", "preparer-name", label + " prints the name of whoever makes the document, unless something else is typed.", tag);
    else if (tag.startsWith("system.") && key === tag) addNote(cx, "changed", "asked-now", label + " filled itself in Word. It is a question now.", tag);
    else if (tag.startsWith("agreement.")) addNote(cx, "changed", "agreement-field", label + " comes from the agreement. In a document made without one it is a question.", tag);
  }
  const detail = /^selected(?:Contact|Director|Shareholder)\.(.+)$/.exec(key)?.[1] ?? null;
  if (detail !== null && !(PERSON_DETAIL_NAMES as readonly string[]).includes(detail)) addNote(cx, "changed", "asked-now", label + " is not filled by picking the person. It is a question of its own now.", tag);
  const letterCase = inCapitals ? "upper" : options.textCase;
  return { text: "{{" + key + "}}", look: date || letterCase ? { date, letterCase, paragraphs: false } : null };
}
