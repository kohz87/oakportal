import type { DraftLine, FinancialDraft } from "./financial-draft";

// The draft with the named fields of one line changed.
export function updateDraftLine(draft: FinancialDraft, key: string, patch: Partial<Omit<DraftLine, "key">>): FinancialDraft {
  return { ...draft, lines: draft.lines.map((line) => (line.key === key ? { ...line, ...patch } : line)) };
}
