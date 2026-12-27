import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { agreementPersonKey } from "@/lib/templates/agreement/agreement-person-key";

// The names of the people an agreement was made with, in its order, also of those who have left the company since.
export async function namesOfAgreementPeople(ctx: Ctx, ids: readonly string[]): Promise<string[]> {
  const db = getScopedDb(ctx);
  const keys = ids.map(agreementPersonKey);
  const idsOf = (kind: string) => keys.flatMap((key) => (key.startsWith(kind) ? [key.slice(kind.length)] : []));
  const [officers, contacts] = await Promise.all([
    db.companyOfficer.findMany({ where: { id: { in: idsOf("officer:") } }, select: { id: true, name: true } }),
    db.contact.findMany({ where: { id: { in: idsOf("contact:") } }, select: { id: true, fullName: true } }),
  ]);
  const names = new Map([...officers.map((one) => ["officer:" + one.id, one.name] as const), ...contacts.map((one) => ["contact:" + one.id, one.fullName] as const)]);
  return keys.flatMap((key) => names.get(key) ?? []);
}
