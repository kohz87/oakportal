import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Which of these record keys ("officer:<id>", "shareholder:<id>", "contact:<id>") name a record that is no longer there. A former officer's
// record is still there.
export async function findGoneIdOwners(ctx: Ctx, keys: readonly string[]): Promise<string[]> {
  if (keys.length === 0) return [];
  const db = getScopedDb(ctx);
  const idsOf = (kind: string) => keys.filter((key) => key.startsWith(kind + ":")).map((key) => key.slice(kind.length + 1));
  const [officers, holders, contacts] = await Promise.all([
    db.companyOfficer.findMany({ where: { id: { in: idsOf("officer") } }, select: { id: true } }),
    db.companyShareholder.findMany({ where: { id: { in: idsOf("shareholder") } }, select: { id: true } }),
    db.contact.findMany({ where: { id: { in: idsOf("contact") }, deletedAt: null }, select: { id: true } }),
  ]);
  const there = new Set([...officers.map((row) => "officer:" + row.id), ...holders.map((row) => "shareholder:" + row.id), ...contacts.map((row) => "contact:" + row.id)]);
  return keys.filter((key) => !there.has(key));
}
