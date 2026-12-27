import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { GonePerson } from "@/lib/templates/agreement/gone-people-text";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { namesOfAgreementPeople } from "./names-of-agreement-people";
import type { AuthorizedRepresentativeSnapshot } from "./representative-types";

// Those an agreement names who can't be chosen any more: their post at the company ended, or they are not in the contacts now. They stay in the agreement until somebody takes them off it, and it can't be sent before.
export async function listGonePeople(ctx: Ctx, companyId: string, { representatives, signerIds }: { representatives: readonly AuthorizedRepresentativeSnapshot[]; signerIds: readonly string[] }): Promise<GonePerson[]> {
  const ids = [...new Set([...representatives.map(({ id }) => id), ...signerIds])].filter(Boolean);
  const fromContacts = ids.flatMap((id) => (id.startsWith("contact:") ? [id.slice("contact:".length)] : []));
  const db = getScopedDb(ctx);
  const [officers, contacts] = await Promise.all([
    db.companyOfficer.findMany({ where: { id: { in: ids }, companyId, ...inOfficeWhere() }, select: { id: true } }),
    db.contact.findMany({ where: { id: { in: fromContacts }, deletedAt: null }, select: { id: true } }),
  ]);
  const here = new Set([...officers.map(({ id }) => id), ...contacts.map(({ id }) => "contact:" + id)]);
  const gone = ids.filter((id) => !here.has(id));
  return Promise.all(gone.map(async (id) => ({ id, name: representatives.find((one) => one.id === id)?.name || (await namesOfAgreementPeople(ctx, [id]))[0] || "Somebody" })));
}
