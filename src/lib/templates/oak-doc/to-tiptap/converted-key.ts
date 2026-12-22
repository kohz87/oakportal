import type { Scope } from "./convert-types";

const RENAMED: ReadonlyMap<string, string> = new Map([
  ["system.currentDate", "today"],
  ["company.capital", "company.paidUpCapital"],
]);

// The key a Word field has in the new template: the same one, so answers and automations still fit. Two fields have another name in
// Oakportal, and in a list of one post ("repeat.officers.secretary") the officer is that post's person ("secretary.name").
export function convertedKey(tag: string, officer: Scope["officer"]): string {
  if (officer && tag.startsWith("officer.")) return officer.base + tag.slice("officer".length);
  return RENAMED.get(tag) ?? tag;
}
