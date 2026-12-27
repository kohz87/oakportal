import type { PersonRecord } from "@/lib/contacts/group-same-person";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { withPersonKeys } from "@/server/contacts/with-person-keys";

// Whose each key of a signature block is, as groupSamePerson reads it: the contact and the ID number of the post, the holding or the contact it names. A key without a post or a holding (hasRecord) has neither, but for a contact's own. companyId: only
// this company's posts and holdings. Server only: no key of a number leaves it.
export async function loadKeyOwners(db: Pick<ScopedTx, "companyOfficer" | "companyShareholder" | "contact">, keys: readonly string[], companyId?: string): Promise<(PersonRecord & { key: string; hasRecord: boolean })[]> {
  const idsOf = (kind: string) => keys.flatMap((key) => (key.startsWith(kind + ":") ? [key.slice(kind.length + 1)] : []));
  const of = companyId === undefined ? {} : { companyId };
  const select = { id: true, name: true, contactId: true, idNumberHash: true, idNumberPrefix: true, idNumberLast4: true } as const;
  const [officers, holders] = await Promise.all([
    db.companyOfficer.findMany({ where: { ...of, id: { in: idsOf("officer") } }, select }),
    db.companyShareholder.findMany({ where: { ...of, id: { in: idsOf("shareholder") } }, select }),
  ]);
  return withPersonKeys(
    db,
    [...new Set(keys)].map((key) => {
      const id = key.slice(key.indexOf(":") + 1);
      const row = key.startsWith("officer:") ? officers.find((one) => one.id === id) : key.startsWith("shareholder:") ? holders.find((one) => one.id === id) : undefined;
      return { key, hasRecord: row !== undefined, contactId: key.startsWith("contact:") ? id : (row?.contactId ?? null), name: row?.name ?? "", idNumberHash: row?.idNumberHash ?? null, idNumberPrefix: row?.idNumberPrefix ?? null, idNumberLast4: row?.idNumberLast4 ?? null };
    }),
  );
}
