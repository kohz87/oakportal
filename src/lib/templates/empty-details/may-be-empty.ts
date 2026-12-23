import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";

const KNOWN: ReadonlySet<string> = new Set(Object.values(PERSON_FIELDS).flatMap((fields) => fields.map((field) => field.key)));

// Whether a field about an entry of a list ("director.address", "item.shares") may be empty where empty details print nothing (hides-empty-details.ts): one Oakportal knows, or a question about each person. Any other is a
// mistake in the template ("director.adress"), which is marked as everywhere. Everybody has a name. A resolution may have only a heading or only its wording, as other says of the one that is not asked about: then the Word
// file printed just that.
export function mayBeEmpty(key: string, other: (key: string) => string): boolean {
  if (key === "resolution.heading") return other("resolution.wording").trim() !== "";
  if (key === "resolution.wording") return other("resolution.heading").trim() !== "";
  return (KNOWN.has(key) || key.startsWith("item.")) && !key.endsWith(".name");
}
