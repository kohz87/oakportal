import { mapNationalityToCountry } from "../../../src/lib/contacts/map-nationality-to-country";

export interface NationalityRow {
  id: string;
  nationality: string | null;
}

export interface NationalityReport {
  mode: "dry-run";
  contactsChecked: number;
  /** Contacts whose saved text is not a country name now, with the country it would become. */
  changes: { contactId: string; from: string; to: string }[];
  /** Contacts already holding a country name exactly as listed. */
  alreadyCountries: number;
  /** Contacts with no nationality saved. */
  blank: number;
  /** Text that matches no country, with how many contacts hold it, for a person to decide. */
  unmapped: { text: string; count: number; contactIds: string[] }[];
  /** Each distinct text and the country it maps to, with the count: the mapping to check before anything is applied. */
  mapping: { from: string; to: string; count: number }[];
}

// What the one-off nationality cleanup would do, worked out from the saved text only. Nothing is written anywhere: this only builds the report.
export function buildNationalityReport(rows: readonly NationalityRow[]): NationalityReport {
  const changes: NationalityReport["changes"] = [];
  const unmapped = new Map<string, { count: number; contactIds: string[] }>();
  const mapping = new Map<string, { to: string; count: number }>();
  let alreadyCountries = 0;
  let blank = 0;
  for (const row of rows) {
    const text = (row.nationality ?? "").trim();
    if (!text) {
      blank++;
      continue;
    }
    const country = mapNationalityToCountry(text);
    if (country === null) {
      const entry = unmapped.get(text) ?? { count: 0, contactIds: [] };
      entry.count++;
      entry.contactIds.push(row.id);
      unmapped.set(text, entry);
      continue;
    }
    if (country === text) {
      alreadyCountries++;
      continue;
    }
    changes.push({ contactId: row.id, from: text, to: country });
    const entry = mapping.get(text) ?? { to: country, count: 0 };
    entry.count++;
    mapping.set(text, entry);
  }
  return {
    mode: "dry-run",
    contactsChecked: rows.length,
    changes,
    alreadyCountries,
    blank,
    unmapped: [...unmapped.entries()].map(([text, value]) => ({ text, ...value })).sort((a, b) => b.count - a.count),
    mapping: [...mapping.entries()].map(([from, value]) => ({ from, ...value })).sort((a, b) => b.count - a.count),
  };
}
