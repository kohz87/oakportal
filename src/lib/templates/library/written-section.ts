import type { NewSectionValues } from "./new-section-values";
import { newSectionDoc } from "./new-section-doc";
import { readSectionSettings } from "./read-section-settings";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SIGNATURE, SIGNATURE_FIELDS, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { trimTitle } from "@/lib/templates/sections/trim-title";
import { SIGNS_AS } from "@/lib/templates/signatures/signs-as";

// A section that is only in one template or one document, from what was typed for it. It looks and starts as one written for the library would. One for signatures holds the block, printed for each of those who sign.
export function writtenSection(values: NewSectionValues, id: string): SectionNode {
  const { signs } = values;
  if (signs) {
    const repeat = signs === "nobody" ? null : signs;
    const block: SignatureAttrs = { role: (repeat && SIGNS_AS[repeat]) ?? "", fields: [...SIGNATURE_FIELDS] };
    const words = values.wording.trim() === "" ? [] : newSectionDoc(values).content!;
    return { type: OAK_SECTION, attrs: { ...newSectionAttrs(id, trimTitle(values.name), values.use), repeat }, content: [...words, { type: OAK_SIGNATURE, attrs: block }] };
  }
  const { numbered, numberStop } = readSectionSettings(null, values.category);
  return { type: OAK_SECTION, attrs: { ...newSectionAttrs(id, trimTitle(values.name), values.use), numbered, ...(numberStop ? { numberStop } : {}) }, content: newSectionDoc(values).content! };
}
