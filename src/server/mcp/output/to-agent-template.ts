import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { isPersonOnlyAnswerKey } from "@/server/generation/is-person-only-answer-key";

// What an agent may see of a template: its name and the answers it needs (keys). The company's own fields are filled by the
// system, so they are left out. ID-number fields are listed with personOnly, so the agent knows a person must fill them.
export function toAgentTemplate(row: {
  id: string;
  name: string;
  category: string;
  description: string | null;
}, keys: readonly string[]) {
  const fields = keys
    .filter((key) => !isCompanyDerivedKey(key) && !key.startsWith("item."))
    .map((key) => ({ key, personOnly: isPersonOnlyAnswerKey(key) }));
  return { id: row.id, name: row.name, category: row.category, description: row.description, fields };
}
