import type { FinancialDraft } from "./financial-draft";

// The draft without the line with this key.
export function removeDraftLine(draft: FinancialDraft, key: string): FinancialDraft {
  return { ...draft, lines: draft.lines.filter((line) => line.key !== key) };
}
