import type { Finding, TableVerification } from "../types";

// One informational warning per table: how many JSON values hold an ID number. No value is shown.
export function idNumberJsonFinding(tv: TableVerification): Finding[] {
  if (tv.idNumberJsonValues === 0) return [];
  return [
    {
      table: tv.table,
      id: null,
      field: "json",
      kind: "sensitive",
      source: null,
      target: null,
      note: tv.idNumberJsonValues + " values hold an ID number; the app masks them on display",
    },
  ];
}
