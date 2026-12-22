import { collectTextBlocks } from "@/lib/templates/collect-text-blocks";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import type { PartialMap } from "@/lib/templates/render-types";
import { fieldsBySection, type FieldUse } from "@/lib/templates/sections/fields-by-section";
import { listSections } from "@/lib/templates/sections/list-sections";
import { askedFieldKeys } from "../asked-field-keys";

// Every value a template asks for or fills in, and where it uses it. An Oakportal template is read from its text and the standard clauses
// in it; without sections, its stored field list counts too, as it did before there were sections. A Word template, and one that has only
// stored HTML, goes by that list: all of it is needed always.
export function templateFieldUses(template: { category: string; contentJson: unknown; placeholders: unknown }, partials: PartialMap): FieldUse[] {
  const { category, contentJson, placeholders } = template;
  const inText = isTiptapNode(contentJson) && collectTextBlocks(contentJson).some((text) => text.trim() !== "") ? fieldsBySection(contentJson, partials) : [];
  if (isTiptapNode(contentJson) && listSections(contentJson).length > 0) return inText;
  const word = isOakDocTemplate(contentJson) ? { customTags: readOakDocAskedTags(contentJson, category) } : null;
  const stored = askedFieldKeys(placeholders, word).filter((key) => !inText.some((use) => use.key === key));
  return [...stored.map((key) => ({ key, sections: [], always: true, decides: [] })), ...inText];
}
