import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The sections a document lists with a tick. Text that stood outside the template's sections has no name and always prints, so it is left out.
export function tickableSections(sections: readonly SectionAttrs[]): SectionAttrs[] {
  return sections.filter((section) => section.use !== "required" || section.title.trim() !== "");
}
