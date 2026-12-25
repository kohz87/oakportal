import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { TemplateKeys } from "@/server/generation/keys-to-give";
import { isPersonOnlyAnswerKey } from "@/server/generation/is-person-only-answer-key";

// What an agent may see of a template: its name and the answers it needs (keys). The company's own fields are filled by the
// system, so they are left out. ID-number fields are listed with personOnly, so the agent knows a person must fill them. optional: the text of other resolutions,
// which may be given in place of what the template's own ask.
export function toAgentTemplate(row: {
  id: string;
  name: string;
  category: string;
  description: string | null;
}, { keys, withText }: TemplateKeys) {
  const fields = keys
    .filter((key) => !isCompanyDerivedKey(key) && !key.startsWith("item."))
    .map((key): { key: string; personOnly: boolean; optional?: true } => ({ key, personOnly: isPersonOnlyAnswerKey(key) }));
  if (withText) fields.push({ key: RESOLUTIONS_TEXT_KEY, personOnly: false, optional: true });
  return { id: row.id, name: row.name, category: row.category, description: row.description, fields };
}
