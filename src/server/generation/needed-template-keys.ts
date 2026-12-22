import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import type { PartialMap } from "@/lib/templates/render-types";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import { listSections } from "@/lib/templates/sections/list-sections";
import { readPlaceholderKeys } from "./read-placeholder-keys";
import { templateFieldUses } from "./sections/template-field-uses";

// The keys an agent or an automation gives for one template, less the keys the company fills in and the per-item keys. An Oakportal
// template asks for the fields in its text and its standard clauses; those only in a section that is off by default and has no rule are
// left out, because only a person can switch such a section on. A Word template asks for its placeholders and its Word asks.
export function neededTemplateKeys(template: { placeholders: unknown; contentJson: unknown; category: string }, partials: PartialMap): string[] {
  const { contentJson, category, placeholders } = template;
  const sections = isTiptapNode(contentJson) ? listSections(contentJson) : [];
  const possible = sections.map(({ attrs }) => ({ id: attrs.id, on: attrs.use !== "off" || wholeRule(attrs) !== null, by: attrs.use === "required" ? ("required" as const) : ("rule" as const) }));
  const keys = isOakDocTemplate(contentJson)
    ? [...readPlaceholderKeys(placeholders), ...readOakDocAskedTags(contentJson, category)]
    : fieldsInUse(templateFieldUses(template, partials), possible).asked;
  return keys.filter((key) => !isCompanyDerivedKey(key) && !key.startsWith("item."));
}
