import type { AgreementListRow } from "./agreement-list-row";

// What an agreement row sorts on under a column key: the words the Status pill shows, the other columns as they are.
export function agreementSortValue(row: AgreementListRow, key: string): unknown {
  if (key === "status") return row.status === "EFFECTIVE" ? "Effective" : row.status === "CANCELLED" ? (row.activatedAt ? "Terminated" : "Cancelled draft") : "Draft";
  return (row as Record<string, unknown>)[key];
}
