import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { arrangeSections } from "@/lib/templates/sections/arrange-sections";
import type { DocumentSections } from "@/lib/templates/sections/document-sections-schema";
import { itemSpecs } from "@/lib/templates/own-fields/item-specs";
import { withDefinitions } from "@/lib/templates/own-fields/with-definitions";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { ComposedTemplate } from "../resolutions/compose-batch-template";
import { templateFieldUses } from "../sections/template-field-uses";
import type { TellProblem } from "../setup/tell-problem";
import { addedClashes } from "./added-clashes";
import { loadAddedSections } from "./load-added-sections";

// A document's template with the sections added to it, in the order of the document. An added section that cannot be put in stops the batch by name, or with tell is told and left out. A Word file has
// no sections, and neither has a template that is stored as HTML only: as they are.
export async function arrangeTemplate(ctx: Ctx, made: ComposedTemplate, sections: DocumentSections | undefined, tell?: TellProblem, evenBinned = false): Promise<ComposedTemplate> {
  const { template, partials } = made;
  if (!sections || sections.order.length === 0 || !isTiptapNode(template.contentJson)) return made;
  const loaded = await loadAddedSections(ctx, sections.added.filter(({ id }) => sections.order.includes(id)), evenBinned);
  const clashes = addedClashes([...readFieldSpecs(template.placeholders, template.uses.map((use) => use.key)), ...itemSpecs(template.placeholders)], loaded, partials);
  for (const [sectionId, problem] of Object.entries({ ...loaded.problems, ...clashes.problems })) {
    if (!tell) throw new ValidationError(template.name + ": " + problem);
    tell({ templateId: template.id, message: problem, sectionId });
  }
  const contentJson = arrangeSections(template.contentJson, sections.order, clashes.nodes, sections.added.length > 0);
  const placeholders = withDefinitions([...(Array.isArray(template.placeholders) ? (template.placeholders as unknown[]) : []), ...loaded.placeholders], contentJson, partials);
  return {
    ...made,
    template: { ...template, contentJson, placeholders, sections: listSections(contentJson), uses: templateFieldUses({ category: template.category, contentJson, placeholders }, partials) },
    clauses: [...made.clauses, ...loaded.clauses.filter(({ id }) => !made.clauses.some((known) => known.id === id))],
  };
}
