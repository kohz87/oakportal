import type { TemplateDataInput } from "@/lib/templates/build-template-data-types";
import { buildOakDocItems } from "@/lib/templates/oak-doc/build-oak-doc-items";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { repeatListTag } from "./repeat-list-tag";
import { toRepeatRows, type RepeatPerson } from "./to-repeat-rows";

// The lists the preview of a template prints: the sample company's directors and shareholders, its primary contact in every list of contacts,
// and one resolution that shows its two fields, so that no repeated section is missing from the preview.
export function previewPeople(sections: readonly SectionAttrs[], { company, contact }: Pick<TemplateDataInput, "company" | "contact">): Record<string, RepeatPerson[] | string> {
  const people = buildOakDocItems(company);
  const sample: RepeatPerson[] = contact ? [{ key: "sample", values: { "contact.name": contact.name, "contact.email": contact.email ?? "", "contact.phone": contact.phone ?? "" } }] : [];
  return Object.fromEntries(
    sections.flatMap((attrs): [string, RepeatPerson[] | string][] => {
      const tag = repeatListTag(attrs);
      if (tag === null) return [];
      if (attrs.repeat === "resolutions") return [["resolution.items", "## {{resolution.heading}}\n{{resolution.wording}}"]];
      return [[tag, attrs.repeat === "contacts" ? sample : toRepeatRows(people[tag] ?? [])]];
    }),
  );
}
