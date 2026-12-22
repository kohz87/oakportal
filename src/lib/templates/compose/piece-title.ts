import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { trimTitle } from "@/lib/templates/sections/trim-title";

// What a part of a template is called: a section by its name, a whole template (pieceCount 1) by the template's, and text between sections
// "Main text", as the editor names it when it becomes a section.
export function pieceTitle(section: SectionNode | null, pieceCount: number, templateName: string): string {
  if (section) return sectionLabel(section.attrs.title);
  return pieceCount === 1 ? trimTitle(templateName) : "Main text";
}
