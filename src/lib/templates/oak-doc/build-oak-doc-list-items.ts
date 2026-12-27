import type { OakDocItem, OakDocPeople } from "./oak-doc-types";
import { officerRolesForTag } from "./officer-roles-for-tag";
import { personItem } from "./person-item";

// The people of each contact, officer, signer and authorised-representative list in the template, by the list's tag. Contact lists
// (named or not) print the company's contacts; an officers list prints the current officers of its roles, each person once (personKey: two who share a name are two). Signers
// and representatives are the ones chosen on the engagement letter's agreement.
export function buildOakDocListItems(tags: readonly string[], people: OakDocPeople): Record<string, OakDocItem[]> {
  const items: Record<string, OakDocItem[]> = {};
  for (const tag of tags) {
    if (tag === "repeat.contacts" || tag.startsWith("repeat.contacts.")) {
      items[tag] = people.contacts.map((person) => personItem("contact", person));
    } else if (tag === "repeat.signers") {
      items[tag] = people.signers.map((person) => personItem("signer", person));
    } else if (tag === "repeat.authorisedRepresentatives") {
      items[tag] = people.representatives.map((person) => personItem("authorisedRepresentative", person));
    } else {
      const roles = officerRolesForTag(tag);
      if (roles === null) continue;
      const seen = new Set<string>();
      items[tag] = people.officers
        .filter((person) => roles.length === 0 || roles.includes(person.rawRole))
        .filter(({ personKey }) => personKey === undefined || (!seen.has(personKey) && !!seen.add(personKey)))
        .map((person) => personItem("officer", person));
    }
  }
  return items;
}
