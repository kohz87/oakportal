import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The sections a document lists with a switch. Text that stood outside the template's sections has no name and always prints, so it is left out. With nothing but
// required ones there is nothing to switch, so none is listed and the text can have the whole width.
export function tickableSections(sections: readonly SectionAttrs[]): SectionAttrs[] {
  if (sections.every((section) => section.use === "required")) return [];
  return sections.filter((section) => section.use !== "required" || section.title.trim() !== "");
}
