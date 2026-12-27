import { mapNationalityToCountry } from "../map-nationality-to-country";
import { isSameName } from "../is-same-name";
import { compareNumbers } from "./compare-numbers";
import type { PersonEntry } from "./person-entry";

export type NotOnePerson = "name" | "number" | "nationality" | "kind" | "contacts";

// Why nobody can say of two people of a company that they are one, by what is recorded of each; null when it is only for a person to say. contacts: each has a contact of their own, so the two contacts are merged instead.
export function whyNotOnePerson(one: readonly PersonEntry[], other: readonly PersonEntry[]): NotOnePerson | null {
  if (!one.some((a) => other.some((b) => isSameName(a.name, b.name)))) return "name";
  if (compareNumbers(one.flatMap(({ numbers }) => numbers), other.flatMap(({ numbers }) => numbers)) === "other") return "number";
  const differ = (own: string[], others: string[]) => own.length > 0 && others.length > 0 && !others.some((value) => own.includes(value));
  const countries = (entries: readonly PersonEntry[]) => entries.flatMap(({ nationalities }) => nationalities.flatMap((text) => (text.trim() ? [mapNationalityToCountry(text) ?? text.trim().toLowerCase()] : [])));
  if (differ(countries(one), countries(other))) return "nationality";
  if (differ(one.flatMap(({ kind }) => kind ?? []), other.flatMap(({ kind }) => kind ?? []))) return "kind";
  const contacts = (entries: readonly PersonEntry[]) => entries.flatMap(({ contactId }) => contactId ?? []);
  return differ(contacts(one), contacts(other)) ? "contacts" : null;
}
