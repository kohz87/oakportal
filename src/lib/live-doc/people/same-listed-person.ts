import type { LivePerson } from "@/lib/live-doc/live-state-schema";

// Whether two rows of a company's list are one person: by whose record they were read from, or by name where one of them does not say (a company,
// whose number is shown whole).
export function sameListedPerson(a: LivePerson, b: LivePerson): boolean {
  if (a.idKey && b.idKey) return a.idKey === b.idKey;
  const nameOf = (one: LivePerson) => (one.fields.name?.value ?? "").trim().toLowerCase();
  return nameOf(a) === nameOf(b);
}
