import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { listFieldAttrs } from "@/lib/live-doc/list-field-attrs";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { entryField } from "./entry-field";

// The person with every detail these repeated sections print about them: one the record does not hold is a blank somebody can fill, and
// belongs to the record the others came from, so somebody from the contacts is not taken for one the company lists.
export function withPatternFields(person: LivePerson, patterns: readonly SectionNode[]): LivePerson {
  const names = patterns.flatMap(({ attrs, content }) =>
    listFieldAttrs(content ?? []).flatMap((field) => (field.person || !attrs.repeat ? [] : (entryField(field.key, attrs.repeat, { list: "", key: "" })?.key ?? []))),
  );
  const record = Object.values(person.fields).some(({ source }) => source === "contact") ? ("contact" as const) : ("company" as const);
  const blank = names.filter((name) => !Object.hasOwn(person.fields, name)).map((name) => [name, { value: "", source: name.startsWith("item.") ? ("person" as const) : record }]);
  return blank.length === 0 ? person : { ...person, fields: { ...person.fields, ...Object.fromEntries(blank) } };
}
