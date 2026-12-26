import type { NewSectionValues } from "@/components/sections/new-section-values";
import { newSectionDoc } from "@/lib/templates/library/new-section-doc";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { trimTitle } from "@/lib/templates/sections/trim-title";

// A section that is only in this template, from what was typed for it. It looks and starts as one written for the library would.
export function newTemplateSection(values: NewSectionValues): SectionNode {
  const { numbered, numberStop } = readSectionSettings(null, values.category);
  return { type: OAK_SECTION, attrs: { ...newSectionAttrs(newSectionId(), trimTitle(values.name), values.use), numbered, ...(numberStop ? { numberStop } : {}) }, content: newSectionDoc(values).content! };
}
