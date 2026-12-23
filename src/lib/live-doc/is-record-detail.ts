const HEADS: ReadonlySet<string> = new Set(["company", "contact", "firm", "today"]);

// Whether a field shows a detail Oakportal reads from its records itself (the company, its contact, the firm, today's date), so that the page lists it under the
// record details and not among the questions.
export function isRecordDetail(key: string): boolean {
  return HEADS.has(key.split(".")[0]!);
}
