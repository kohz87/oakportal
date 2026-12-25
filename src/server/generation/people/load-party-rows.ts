import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { PartyRow } from "@/lib/templates/party/party-types";
import { inOfficeWhere } from "@/server/companies/in-office-where";

// The current officers and shareholders of a company, one row each, with the ID-number hash they are grouped by. Server only: rows
// are never returned by an action (use loadCompanyParties for the browser).
export async function loadPartyRows(ctx: Ctx, companyId: string): Promise<{ companyName: string; rows: PartyRow[] }> {
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const [officers, holders] = await Promise.all([
    db.companyOfficer.findMany({ where: { companyId, ...inOfficeWhere() }, orderBy: { name: "asc" }, select: { id: true, contactId: true, name: true, role: true, idNumberHash: true } }),
    db.companyShareholder.findMany({ where: { companyId, isCurrent: true }, orderBy: { name: "asc" }, select: { id: true, contactId: true, name: true, shareholderType: true, idNumberHash: true } }),
  ]);
  const contactIds = [...officers, ...holders].flatMap((row) => (row.contactId ? [row.contactId] : []));
  const companies = contactIds.length ? await db.contact.findMany({ where: { id: { in: contactIds }, contactType: "CORPORATE" }, select: { id: true } }) : [];
  const corporate = new Set(companies.map((contact) => contact.id));
  const officerRows: PartyRow[] = officers.map((officer) => ({
    id: officer.id,
    source: "officers",
    contactId: officer.contactId,
    idNumberHash: officer.idNumberHash,
    name: officer.name,
    role: officer.role,
    corporate: corporate.has(officer.contactId ?? ""),
  }));
  const holderRows: PartyRow[] = holders.map((holder) => ({
    id: holder.id,
    source: "shareholders",
    contactId: holder.contactId,
    idNumberHash: holder.idNumberHash,
    name: holder.name,
    role: "",
    corporate: holder.shareholderType === "CORPORATE" || corporate.has(holder.contactId ?? ""),
  }));
  return { companyName: company.name, rows: [...officerRows, ...holderRows] };
}
