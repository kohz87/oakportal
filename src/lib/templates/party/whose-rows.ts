import { groupSamePerson } from "@/lib/contacts/group-same-person";
import type { PartyRow } from "./party-types";

// Whose each post and holding of a company is (groupSamePerson). self: by its own record alone, its contact, else its ID number, else only itself. person: the same, but one without a contact also belongs to the contact with its
// number. A contact who has shares already gets no more this way, because each holding prints a line of its own. Nothing is written, and no row is lost.
export function whoseRows<T extends PartyRow>(rows: readonly T[]): (T & { self: string; person: string })[] {
  const selfOf = (row: T) => (row.contactId ? "contact:" + row.contactId : row.idNumberHash ? "number:" + row.idNumberHash : row.source + ":" + row.id);
  const holds = (person: string) => rows.some((row) => row.source === "shareholders" && selfOf(row) === person);
  const owner = new Map(groupSamePerson(rows).flatMap((group) => {
    const contact = group.find(({ contactId }) => contactId);
    return group.map((row) => [row, contact ? selfOf(contact) : selfOf(row)] as const);
  }));
  return rows.map((row) => {
    const [self, person] = [selfOf(row), owner.get(row)!];
    return { ...row, self, person: person !== self && row.source === "shareholders" && holds(person) ? self : person };
  });
}
