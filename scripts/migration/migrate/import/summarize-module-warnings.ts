import { shownCode } from "../../../../src/lib/labels/shown-code";
import type { ModuleResult } from "../context/types";

// One line per table and reason, with a count: "Company: duplicate of an earlier row: uen left empty (3)". No row values,
// because the messages name fields and rules only.
export function summarizeModuleWarnings(result: ModuleResult): string[] {
  const counts = new Map<string, number>();
  for (const warning of result.warnings) {
    const line = warning.table === "" ? warning.message : shownCode(warning.table) + ": " + warning.message;
    counts.set(line, (counts.get(line) ?? 0) + 1);
  }
  return [...counts].map(([line, count]) => (count > 1 ? line + " (" + count + ")" : line));
}
