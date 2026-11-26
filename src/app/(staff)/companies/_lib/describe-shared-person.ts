import { joinWithAnd } from "./join-with-and";

// One line for a person linked to several companies, grouped by relationship:
// "Director of Harbourline Logistics and Kestrel Marine, shareholder of Fernhill Education".
// Relationships keep the order they first appear in; only the first phrase starts with a capital.
export function describeSharedPerson(companies: readonly { name: string; relationships: readonly string[] }[]): string {
  const namesByRelationship = new Map<string, string[]>();
  for (const company of companies) {
    for (const relationship of company.relationships) {
      const names = namesByRelationship.get(relationship) ?? [];
      names.push(company.name);
      namesByRelationship.set(relationship, names);
    }
  }
  return [...namesByRelationship.entries()]
    .map(([relationship, names], index) => {
      const phrase = relationship + " of " + joinWithAnd(names);
      return index === 0 ? phrase : phrase.charAt(0).toLowerCase() + phrase.slice(1);
    })
    .join(", ");
}
