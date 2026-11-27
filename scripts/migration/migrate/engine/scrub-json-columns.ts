import { scrubSensitiveJson } from "../transform/scrub-sensitive-json";
import type { TargetColumn } from "./target-columns";

// S6: every JSON column the migration copies is scrubbed: ID-number keys are dropped and NRIC/FIN-shaped strings masked.
// (ID numbers that belong to a contact are kept encrypted in their own columns, not in JSON.)
export function scrubJsonColumns(data: Record<string, unknown>, cols: Map<string, TargetColumn>): void {
  for (const [name, value] of Object.entries(data)) {
    if (value === null || value === undefined || !cols.get(name)?.dataType.startsWith("json")) continue;
    data[name] = scrubSensitiveJson(value);
  }
}
