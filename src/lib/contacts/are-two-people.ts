import type { PersonRecord } from "./group-same-person";
import { haveOtherNumbers } from "./have-other-numbers";

// Whether what is recorded of one person and of another is known to be of two people: each has a contact and they are others, or, where one has none, their ID numbers differ. Records that say less may be one person's or two's: that is for a
// person to say.
export function areTwoPeople(one: readonly PersonRecord[], other: readonly PersonRecord[]): boolean {
  const contactsOf = (records: readonly PersonRecord[]) => records.flatMap(({ contactId }) => contactId ?? []);
  const [contacts, others] = [contactsOf(one), contactsOf(other)];
  return contacts.length > 0 && others.length > 0 ? !others.some((id) => contacts.includes(id)) : haveOtherNumbers(one, other);
}
