import { isNotCompared } from "../expected/is-not-compared";
import type { Finding } from "../types";
import { displayValue } from "./display-value";
import { valuesMatch } from "./values-match";

export interface FieldCompareInput {
  table: string;
  id: string;
  // The value the mapping gives for each target field (after rules, relations and coercion).
  expected: Record<string, unknown>;
  // Target field -> source field it came from.
  sources: Record<string, string>;
  // Fields that only need to be set or unset (a link to a user whose id may differ).
  presenceOnly: ReadonlySet<string>;
  ignore: ReadonlySet<string>;
  source: Record<string, unknown>;
  target: Record<string, unknown>;
  // --show-masked: show text with ID numbers and emails masked instead of length and tag.
  showMasked?: boolean;
}

// Compares each mapped field of one row with the stored value. Only mismatches are returned.
export function compareFields(input: FieldCompareInput): Finding[] {
  const findings: Finding[] = [];
  for (const [field, expected] of Object.entries(input.expected)) {
    if (input.ignore.has(field) || isNotCompared(field)) continue;
    const actual = input.target[field];
    const sourceField = input.sources[field] ?? field;
    const sourceValue = input.source[sourceField];
    let same: boolean;
    if (input.presenceOnly.has(field)) {
      const expectedEmpty = expected === null || expected === undefined;
      const actualEmpty = actual === null || actual === undefined;
      same = expectedEmpty === actualEmpty;
    } else {
      same = valuesMatch(expected, actual);
    }
    if (same) continue;
    findings.push({
      table: input.table,
      id: input.id,
      field,
      kind: "mismatch",
      source: displayValue(sourceField, sourceValue, input.showMasked),
      target: displayValue(field, actual, input.showMasked),
      note: null,
    });
  }
  return findings;
}
