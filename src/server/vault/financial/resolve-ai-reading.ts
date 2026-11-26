// Categories whose uploads are read with AI when the person leaves the choice on automatic. Contracts, bank statements,
// corporate filings and the rest carry names, addresses, account numbers and salaries, so they are not sent to a model
// unless the person explicitly picks "Read with AI". (Expense claims are a sub-category of Payroll that the upload does
// not set, so they are read when the person picks "Read with AI".)
const AUTO_AI_CATEGORIES: ReadonlySet<string> = new Set(["ACCOUNTS_PAYABLE", "ACCOUNTS_RECEIVABLE"]);

// Whether an upload is read with AI: always when chosen, never when declined, and on automatic only for those categories.
export function resolveAiReading(aiMode: "AUTO" | "AI" | "NONE", category: string | null | undefined): boolean {
  if (aiMode === "AI") return true;
  if (aiMode === "NONE") return false;
  return category !== null && category !== undefined && AUTO_AI_CATEGORIES.has(category);
}
