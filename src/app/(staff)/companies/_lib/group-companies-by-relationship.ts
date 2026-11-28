// Groups a person's companies under each relationship, in first-seen order.
// Labels are plain English with a capital first letter ("director" or "SHAREHOLDER" becomes "Director").
import { relationshipLabel } from "./relationship-label";

export type RelationshipGroup = { label: string; companies: { companyId: string; name: string }[] };

export function groupCompaniesByRelationship(
  companies: readonly { companyId: string; name: string; relationships: readonly string[] }[],
): RelationshipGroup[] {
  const groups = new Map<string, RelationshipGroup>();
  for (const company of companies) {
    const labels = company.relationships.length > 0 ? company.relationships : [""];
    for (const label of new Set(labels.map(relationshipLabel))) {
      const group = groups.get(label) ?? { label, companies: [] };
      group.companies.push({ companyId: company.companyId, name: company.name });
      groups.set(label, group);
    }
  }
  return [...groups.values()];
}
