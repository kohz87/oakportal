import { PARTY_KINDS } from "./party-fields";
import { readPartyRows } from "./read-party-rows";

// The party rows of a submitted form as flat "<kind>.<row>.<field>" values, skipped rows removed and numbers closed up,
// for the form to show again after an error. Empty fields are left out.
export function compactPartyValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const kind of PARTY_KINDS) {
    readPartyRows(formData, kind).forEach((row, index) => {
      for (const [field, text] of Object.entries(row)) if (text !== "") values[kind + "." + index + "." + field] = text;
    });
  }
  return values;
}
