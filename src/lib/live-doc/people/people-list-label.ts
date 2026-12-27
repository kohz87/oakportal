import { personSectionLabel } from "@/lib/templates/oak-doc/person-section-label";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";

// What a list of people of a document is called, on its card and where somebody is still to be chosen for it: contacts by the name of their section, officers by the posts they are listed for.
export function peopleListLabel(section: SectionAttrs): string {
  if (section.repeat === "signers") return "Signs for the client";
  return section.repeat === "contacts" ? sectionLabel(section.title) : personSectionLabel(repeatListTag(section) ?? "");
}
