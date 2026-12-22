import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import { readPlaceholderKeys } from "@/server/generation/read-placeholder-keys";

// The keys a person or an automation must give for one template: its placeholders and the Word asks, less the keys the company fills in
// and the per-item keys. The same rule generateAgentDocument uses.
export function neededTemplateKeys(template: { placeholders: unknown; contentJson: unknown; category: string | null }): string[] {
  return [...readPlaceholderKeys(template.placeholders), ...readOakDocAskedTags(template.contentJson, template.category)].filter(
    (key) => !isCompanyDerivedKey(key) && !key.startsWith("item."),
  );
}
