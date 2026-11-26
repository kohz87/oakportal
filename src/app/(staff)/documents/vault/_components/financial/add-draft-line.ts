import type { DraftLine, FinancialDraft } from "./financial-draft";
import { newDraftLine } from "./new-draft-line";

// The draft with one more blank line at the end.
export function addDraftLine(draft: FinancialDraft): FinancialDraft {
  const line: DraftLine = newDraftLine();
  return { ...draft, lines: [...draft.lines, line] };
}
