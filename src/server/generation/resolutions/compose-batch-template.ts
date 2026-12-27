import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { withDefinitions } from "@/lib/templates/own-fields/with-definitions";
import type { PartialMap } from "@/lib/templates/render-types";
import { composeResolutions } from "@/lib/templates/resolutions/compose-resolutions";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { typedLinkProblem } from "@/lib/templates/resolutions/typed-link-problem";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { BatchTemplate } from "../sections/load-batch-templates";
import { templateFieldUses } from "../sections/template-field-uses";
import type { TellProblem } from "../setup/tell-problem";
import { loadResolutionClauses } from "./load-resolution-clauses";

// clauses: each clause by its name, as it was read, to seal and to show. off: the sections of the resolutions that are switched off.
export type ComposedTemplate = { template: BatchTemplate; partials: PartialMap; off: string[]; problems: Record<string, string>; clauses: { id: string; name: string; doc: unknown }[] };

// A template as one document has it: with its resolutions as sections of its own. A resolution that is on and cannot be printed stops the batch, or with tell is told, by the
// resolution's id too (problems). evenBinned: see loadResolutionClauses.
export async function composeBatchTemplate(ctx: Ctx, template: BatchTemplate, list: ResolutionList, partials: PartialMap, tell?: TellProblem, evenBinned = false): Promise<ComposedTemplate> {
  const word = isOakDocTemplate(template.contentJson);
  const clauses = word ? new Map() : await loadResolutionClauses(ctx, list.items.flatMap((item) => (item.kind === "PARTIAL" ? [item.partialId] : [])), evenBinned);
  const problems: Record<string, string> = {};
  for (const item of list.items) {
    if (item.on === false) continue;
    const wrong =
      item.kind === "CUSTOM" ? (item.body.trim() === "" ? "It has no wording yet." : typedLinkProblem(item.heading + "\n" + item.body))
      : word ? "A Word file takes in no section of the library. Write its wording here, or use the Oakportal version of the template."
      : (clauses.get(item.partialId)?.problem ?? null);
    if (wrong === null) continue;
    problems[item.id] = wrong;
    const message = "Resolution “" + (item.heading || "without a heading") + "” in " + template.name + " cannot be printed. " + wrong;
    if (!tell) throw new ValidationError(message);
    tell({ templateId: template.id, message, sectionId: "res-" + item.id });
  }
  const subject = typedLinkProblem(list.subject);
  if (subject !== null) {
    const message = "The subject line in " + template.name + " cannot be printed. " + subject;
    if (!tell) throw new ValidationError(message);
    tell({ templateId: template.id, message });
  }
  if (word) return { template: list.items.length > 0 ? { ...template, uses: template.uses.filter((use) => use.key !== RESOLUTIONS_TEXT_KEY) } : template, partials, off: [], problems, clauses: [] };
  const made = composeResolutions(template.contentJson as TiptapNode, list, clauses);
  const all = new Map([...partials, ...made.partials]);
  const placeholders = withDefinitions([...(Array.isArray(template.placeholders) ? (template.placeholders as unknown[]) : []), ...made.placeholders], made.doc, all);
  return {
    template: { ...template, contentJson: made.doc, placeholders, sections: listSections(made.doc), uses: templateFieldUses({ category: template.category, contentJson: made.doc, placeholders }, all) },
    partials: all,
    off: made.off,
    problems,
    clauses: [...clauses.values()].map(({ id, name, doc }) => ({ id, name, doc })),
  };
}
