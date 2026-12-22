import { officerRolesForTag } from "@/lib/templates/oak-doc/officer-roles-for-tag";
import type { ConvertedField } from "./conversion-report-schema";

const PICKERS: ReadonlyMap<string, string[]> = new Map([
  ["selectedDirector", ["directors"]],
  ["selectedShareholder", ["shareholders"]],
  ["selectedContact", ["contacts"]],
]);

// For a field about one picked person: the start of its key ("secretary") and which of the company's people may be picked (none means any).
// Null for any other field.
export function personFieldBase({ tag, key, list }: Pick<ConvertedField, "tag" | "key" | "list">): { base: string; groups: string[] } | null {
  const head = key.split(".")[0] ?? key;
  const picker = PICKERS.get(head);
  if (picker) return { base: head, groups: picker };
  if (!list || !tag.startsWith("officer.") || key === tag) return null;
  const roles = officerRolesForTag(list) ?? [];
  const only = (word: string) => roles.length > 0 && roles.every((role) => role.toUpperCase().includes(word));
  return { base: head, groups: only("SECRETARY") ? ["secretaries"] : only("DIRECTOR") ? ["directors"] : [] };
}
