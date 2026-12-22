import type { Ctx } from "@/lib/ctx/types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { partialMap } from "@/lib/templates/partial-map";
import { askedFieldKeys } from "@/server/generation/asked-field-keys";
import { loadPartials } from "@/server/generation/load-partials";
import { templateFieldUses } from "@/server/generation/sections/template-field-uses";
import { findWordTemplateStates } from "./find-word-template-states";

// The values one template asks a person for, with the type each has now: what the Field types card on the template page lists.
export async function loadTemplateFieldSpecs(ctx: Ctx, template: { id: string; placeholders: unknown; contentJson: unknown }): Promise<FieldSpec[]> {
  const word = isOakDocTemplate(template.contentJson) ? ((await findWordTemplateStates(ctx, [template.id])).get(template.id) ?? { customTags: [] }) : null;
  // The fields inside its standard clauses too, so that their types can be set.
  const asked = word ? askedFieldKeys(template.placeholders, word) : templateFieldUses({ category: "", ...template }, partialMap(await loadPartials(ctx))).map((use) => use.key);
  const keys = asked.filter((key) => !isCompanyDerivedKey(key));
  return readFieldSpecs(template.placeholders, keys.sort((a, b) => a.localeCompare(b)));
}
