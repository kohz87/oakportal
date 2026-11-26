import { MAX_FORM_PARTY_ROWS, PARTY_FIELDS, type PartyKind } from "./party-fields";
import { readFormText } from "../../_shared/read-form-text";

// The filled-in rows of one repeatable section, in order, as field name to trimmed text. A row with nothing typed
// in it is skipped, so the rows are numbered from 0 again; the form shows them back the same way after an error
// (see compactPartyValues), so an error such as "officers.1.name" always points at the right row.
export function readPartyRows(formData: FormData, kind: PartyKind): Record<string, string>[] {
  const { entry, choice } = PARTY_FIELDS[kind];
  const rows: Record<string, string>[] = [];
  for (let index = 0; index < MAX_FORM_PARTY_ROWS + 30; index += 1) {
    const row: Record<string, string> = {};
    for (const field of [...entry, ...choice]) row[field] = readFormText(formData, kind + "." + index + "." + field);
    if (entry.some((field) => row[field] !== "")) rows.push(row);
  }
  return rows;
}
