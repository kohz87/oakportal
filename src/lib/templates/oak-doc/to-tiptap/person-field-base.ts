import type { ConvertedField } from "./conversion-report-schema";

const PICKERS: ReadonlyMap<string, string[]> = new Map([
  ["selectedDirector", ["directors"]],
  ["selectedShareholder", ["shareholders"]],
  ["selectedContact", ["contacts"]],
]);

// For a field about one picked person: the start of its key ("selectedDirector") and which of the company's people may be picked (none means any).
// Null for any other field.
export function personFieldBase({ key }: Pick<ConvertedField, "key">): { base: string; groups: string[] } | null {
  const head = key.split(".")[0] ?? key;
  const picker = PICKERS.get(head);
  return picker ? { base: head, groups: picker } : null;
}
