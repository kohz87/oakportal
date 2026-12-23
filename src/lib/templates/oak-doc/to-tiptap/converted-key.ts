const RENAMED: ReadonlyMap<string, string> = new Map([
  ["system.currentDate", "today"],
  ["company.capital", "company.paidUpCapital"],
]);

// The key a Word field has in the new template: the same one, so answers and automations still fit. Two fields have another name in
// Oakportal.
export function convertedKey(tag: string): string {
  return RENAMED.get(tag) ?? tag;
}
