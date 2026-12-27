import type { ScopedTx } from "@/lib/db/scoped-types";
import { idNumberKey, type StoredNumber } from "./id-number-key";

type Stored = StoredNumber & { contactId: string | null; name: string };
type Known = { numberKey: string | null; contactName: string | null; contactNumberKey: string | null };

// Records with what groupSamePerson needs to say who is one person: their ID number and the name and number of the contact each is linked to, as they are compared (idNumberKey). The columns it is judged by are taken out. For the server's own use:
// no key goes to the browser.
export async function withPersonKeys<T extends Stored>(db: Pick<ScopedTx, "contact">, records: readonly T[]): Promise<(Omit<T, keyof StoredNumber> & Known)[]> {
  const ids = [...new Set(records.flatMap(({ contactId }) => contactId ?? []))];
  const contacts = ids.length === 0 ? [] : await db.contact.findMany({ where: { id: { in: ids } }, select: { id: true, fullName: true, idNumberHash: true, idNumberPrefix: true, idNumberLast4: true } });
  const known = new Map(contacts.map(({ id, fullName, ...stored }) => [id, { contactName: fullName, contactNumberKey: idNumberKey(stored) }]));
  return records.map(({ idNumberHash, idNumberPrefix, idNumberLast4, ...record }) => ({ ...record, numberKey: idNumberKey({ idNumberHash, idNumberPrefix, idNumberLast4 }), ...(known.get(record.contactId ?? "") ?? { contactName: null, contactNumberKey: null }) }));
}
