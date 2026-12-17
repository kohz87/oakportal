import type { FieldSpec } from "./field-spec";
import { formatFieldValue } from "./format-field-value";

// Every value that has a spec, printed. Keys with no spec pass through as they are; a number is grouped only when its key counts something
// (ends "_shares" or "_count"). dates holds the ISO date of each date-typed value,
// for the document's date controls.
export function formatFieldValues(
  master: Readonly<Record<string, string>>,
  specs: readonly FieldSpec[],
): { values: Record<string, string>; dates: Record<string, string> } {
  const byKey = new Map(specs.map((spec) => [spec.key, spec]));
  const values: Record<string, string> = { ...master };
  const dates: Record<string, string> = {};
  for (const [key, value] of Object.entries(master)) {
    const spec = byKey.get(key);
    if (!spec) continue;
    const formatted = formatFieldValue(value, spec.type, { group: /_(shares|count)$/.test(key) });
    values[key] = formatted.text;
    if (formatted.iso) dates[key] = formatted.iso;
  }
  return { values, dates };
}
