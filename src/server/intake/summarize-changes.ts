import { formatIntakeValue } from "./format-intake-value";

export interface ChangeLine {
  label: string;
  value: string;
}

// Read-only lines for an agent proposal that has no field rows: "companyId" becomes "Company id".
export function summarizeChanges(changes: unknown): ChangeLine[] {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) return [];
  return Object.entries(changes as Record<string, unknown>)
    .filter(([key]) => key !== "flags" && key !== "applyResult")
    .map(([key, value]) => {
      const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
      return { label: spaced.charAt(0).toUpperCase() + spaced.slice(1), value: formatIntakeValue(value) };
    });
}
