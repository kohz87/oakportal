import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { hasPermission } from "@/lib/permissions/has-permission";

// Somebody a company may have listed once and whom a question no longer offers. name: what the company's own records call them (a contact's
// own name only for someone who may read contacts), else null. left: they were one of the company's people at that moment (since) and have
// stopped being one in some way: a post ended, shares passed on, a contact unlinked. An end counts from its date or, when that is
// later, from when its row was last written: a resignation is often recorded weeks after its date, and until then the person was listed.
export async function findFormerPerson(ctx: Ctx, input: { companyId: string; key: string; since: Date }): Promise<{ name: string | null; left: boolean }> {
  const db = getScopedDb(ctx);
  const { companyId, since } = input;
  const [kind = "", id = ""] = input.key.split(":");
  const linked = kind === "contact";
  const [officers, holders, links] = await Promise.all([
    kind === "shareholder" ? [] : db.companyOfficer.findMany({ where: { companyId, ...(linked ? { contactId: id } : { id }) }, orderBy: { updatedAt: "desc" }, select: { name: true, isCurrent: true, cessationDate: true, updatedAt: true } }),
    kind === "officer" ? [] : db.companyShareholder.findMany({ where: { companyId, ...(linked ? { contactId: id } : { id }) }, orderBy: { updatedAt: "desc" }, select: { name: true, isCurrent: true, transferDate: true, updatedAt: true } }),
    linked ? db.companyContact.findMany({ where: { companyId, contactId: id }, select: { deletedAt: true } }) : [],
  ]);
  const [today, then] = [sgToday(), sgToday(since)];
  const endedSince = (date: Date | null, recorded: Date) => (date !== null && date > then) || recorded >= since;
  const left =
    officers.some((row) => (!row.isCurrent || (row.cessationDate !== null && row.cessationDate <= today)) && endedSince(row.cessationDate, row.updatedAt)) ||
    holders.some((row) => !row.isCurrent && endedSince(row.transferDate, row.updatedAt)) ||
    links.some((row) => row.deletedAt !== null && row.deletedAt >= since);
  const own = officers[0]?.name ?? holders[0]?.name;
  if (own || !linked || !(await hasPermission(ctx, "contacts", "read"))) return { name: own ?? null, left };
  return { name: (await db.contact.findFirst({ where: { id }, select: { fullName: true } }))?.fullName ?? null, left };
}
