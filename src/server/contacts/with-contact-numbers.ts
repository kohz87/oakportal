import type { PersonRecord } from "@/lib/contacts/group-same-person";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Records with the ID number (its hash) of the contact each is linked to, which groupSamePerson needs to say who is one person. For the server's own use: the hash never goes to the browser.
export async function withContactNumbers<T extends PersonRecord>(db: Pick<ScopedTx, "contact">, records: readonly T[]): Promise<(T & { contactIdNumberHash: string | null })[]> {
  const ids = [...new Set(records.flatMap(({ contactId }) => contactId ?? []))];
  const contacts = ids.length === 0 ? [] : await db.contact.findMany({ where: { id: { in: ids } }, select: { id: true, idNumberHash: true } });
  return records.map((record) => ({ ...record, contactIdNumberHash: contacts.find(({ id }) => id === record.contactId)?.idNumberHash ?? null }));
}
