import { idLabel } from "../oak-doc/id-label";
import { maskedId } from "../masked-id";
import type { PartyRow } from "./party-types";

type Said = { identificationType: string | null; nationality: string | null; address: string | null };
/** hasNumber: an ID number is recorded, also one too short to show. contact: what the contact it is linked to says; null without one. */
export type TellingRow = PartyRow & Said & { person: string; idNumberPrefix: string | null; idNumberLast4: string | null; hasNumber?: boolean; contact: Said | null; email: string; contactIdNumber: { prefix: string | null; last4: string | null } | null };

// What tells people of one name apart, in words, by person: their ID with its last letters as everywhere masked; that they are recorded by name only, so nobody can say who else they are; else their email, address or
// nationality. Nothing for a name only one person has.
export function tellApart(rows: readonly TellingRow[]): Map<string, string> {
  const nameOf = (row: TellingRow) => row.name.replace(/[\s,.]+/g, " ").trim().toLowerCase();
  const people = new Map<string, TellingRow[]>();
  for (const row of rows) people.set(row.person, [...(people.get(row.person) ?? []), row]);
  const said = new Map<string, string>();
  for (const [person, own] of people) {
    if (!rows.some((row) => row.person !== person && own.some((one) => nameOf(one) === nameOf(row)))) continue;
    const ids = own.flatMap((row) => {
      const id = maskedId(row.idNumberPrefix, row.idNumberLast4);
      const known = row.contactIdNumber ? maskedId(row.contactIdNumber.prefix, row.contactIdNumber.last4) : null;
      return [...(id ? [idLabel(row.identificationType, row.corporate) + " " + id] : []), ...(known ? [idLabel(row.contact?.identificationType ?? null, row.corporate) + " " + known] : [])];
    });
    const first = (of: (row: TellingRow) => string | null | undefined) => own.map(of).find((text) => text?.trim())?.trim();
    const address = first((row) => row.address ?? row.contact?.address);
    const isNameOnly = own.every((row) => !row.contactId && !row.numberKey && !row.hasNumber);
    said.set(person, ids[0] ?? (isNameOnly ? "recorded by name only" + (address ? ", " + address : "") : first((row) => row.email) || address || first((row) => row.nationality ?? row.contact?.nationality) || (own.some((row) => row.contactId) ? "in the contacts" : "recorded with an ID number")));
  }
  return said;
}
