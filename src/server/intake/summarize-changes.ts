import { formatIntakeValue } from "./format-intake-value";
import { summarizeFinancialChanges } from "./summarize-financial-changes";

export interface ChangeLine {
  label: string;
  value: string;
}

// Labels that read better than the key turned into words.
const LABELS: Record<string, string> = { fromEmail: "From (sender address)", toEmails: "To" };

// Read-only lines for an agent proposal that has no field rows: "companyId" becomes "Company id".
export function summarizeChanges(changes: unknown): ChangeLine[] {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) return [];
  const financial = summarizeFinancialChanges(changes);
  if (financial) return financial;
  return Object.entries(changes as Record<string, unknown>)
    .filter(([key]) => key !== "flags" && key !== "applyResult")
    .map(([key, value]) => {
      const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
      return { label: LABELS[key] ?? spaced.charAt(0).toUpperCase() + spaced.slice(1), value: formatIntakeValue(value) };
    });
}
