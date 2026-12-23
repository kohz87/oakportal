import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The encrypted number behind each record key ("officer:<id>", "shareholder:<id>" or "contact:<id>"): the record's own, else the
// linked contact's, with its keyed hash. A record with neither is left out. person groups the keys of one contact, so a person is counted once. Reads only;
// nothing is decrypted here.
export async function findIdTargets(ctx: Ctx, keys: readonly string[]): Promise<{ key: string; person: string; encrypted: string; hash: string | null }[]> {
  if (keys.length === 0) return [];
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const idsOf = (kind: string) => [...new Set(keys.filter((key) => key.startsWith(kind + ":")).map((key) => key.slice(kind.length + 1)))];
  const select = { id: true, contactId: true, idNumberEncrypted: true, idNumberHash: true } as const;
  const [officers, holders] = await Promise.all([
    db.companyOfficer.findMany({ where: { id: { in: idsOf("officer") } }, select }),
    db.companyShareholder.findMany({ where: { id: { in: idsOf("shareholder") } }, select }),
  ]);
  const linked = [...officers, ...holders].flatMap((row) => (row.contactId ? [row.contactId] : []));
  const contacts = await db.contact.findMany({ where: { id: { in: [...idsOf("contact"), ...linked] }, deletedAt: null }, select: { id: true, idNumberEncrypted: true, idNumberHash: true } });
  const ofContact = new Map(contacts.map((contact) => [contact.id, contact]));
  const records = [
    ...officers.map((row) => ({ key: "officer:" + row.id, contactId: row.contactId, own: row })),
    ...holders.map((row) => ({ key: "shareholder:" + row.id, contactId: row.contactId, own: row })),
    ...idsOf("contact").map((id) => ({ key: "contact:" + id, contactId: id, own: ofContact.get(id) ?? null })),
  ];
  return records.flatMap((record) => {
    const { idNumberEncrypted: encrypted = null, idNumberHash: hash = null } = (record.own?.idNumberEncrypted ? record.own : ofContact.get(record.contactId ?? "")) ?? {};
    return encrypted ? [{ key: record.key, person: record.contactId ? "contact:" + record.contactId : record.key, encrypted, hash }] : [];
  });
}
