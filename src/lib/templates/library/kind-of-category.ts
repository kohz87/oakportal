import { SECTION_KINDS, type SectionKind } from "./section-kinds";

// The kind of a section from its stored category; one Oakportal does not know is an ordinary section.
export function kindOfCategory(category: string): SectionKind {
  if (category === SECTION_KINDS.resolution.category) return "resolution";
  return category === SECTION_KINDS.scope.category ? "scope" : "ordinary";
}
