import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { inOfficeWhere } from "@/server/companies/in-office-where";

// The officer roles and shareholdings a contact holds, by company id (current appointments and holdings only), for the
// Companies card on the contact page: for example "Director" or "Shareholder 50%". Needs companies:read.
export async function listContactRoles(ctx: Ctx, contactId: string): Promise<Map<string, string[]>> {
  await requirePermission(ctx, "contacts", "read");
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const [officers, holders] = await Promise.all([
    db.companyOfficer.findMany({ where: { contactId, ...inOfficeWhere() }, select: { companyId: true, role: true } }),
    db.companyShareholder.findMany({ where: { contactId, isCurrent: true }, select: { companyId: true, percentageHeld: true } }),
  ]);
  const roles = new Map<string, string[]>();
  const add = (companyId: string, text: string) => roles.set(companyId, [...(roles.get(companyId) ?? []), text]);
  for (const officer of officers) add(officer.companyId, officer.role.charAt(0) + officer.role.slice(1).toLowerCase().replaceAll("_", " "));
  for (const holder of holders) add(holder.companyId, holder.percentageHeld ? "Shareholder " + String(holder.percentageHeld) + "%" : "Shareholder");
  return roles;
}
