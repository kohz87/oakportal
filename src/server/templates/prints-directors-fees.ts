import type { Ctx } from "@/lib/ctx/types";
import { partialMap } from "@/lib/templates/partial-map";
import { loadPartials } from "@/server/generation/load-partials";
import { templateFieldUses } from "@/server/generation/sections/template-field-uses";

// Whether a template prints directors' fees, or decides a section by them, its standard clauses included: only then does it matter which
// question holds the document's financial year.
export async function printsDirectorsFees(ctx: Ctx, template: { placeholders: unknown; contentJson: unknown }): Promise<boolean> {
  return templateFieldUses({ category: "", ...template }, partialMap(await loadPartials(ctx))).some((use) => use.key === "company.directorsFees");
}
