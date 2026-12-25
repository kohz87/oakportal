import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import type { CompanySnapshot, ContactSnapshot } from "@/lib/templates/build-template-data-types";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { loadCompanyDetails } from "./load-company-details";
import { loadPreviewContact } from "./load-preview-contact";

export type PreviewSnapshot = {
  company: CompanySnapshot;
  contact: ContactSnapshot | null;
  firmName: string;
  firmAddress: string | null;
  firmUen: string | null;
};

// The snapshot of one live company: its current officers, shareholders, record details (activity, auditor, GST, share classes, directors' fees) and primary contact, with the firm name, address and UEN
// from the workspace. ID numbers are read as stored prefix and last four only (a company's UEN in full). The single source of template data.
export async function loadCompanySnapshot(ctx: Ctx, companyId: string): Promise<PreviewSnapshot> {
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({
    where: { id: companyId, deletedAt: null },
    select: {
      id: true,
      name: true,
      uen: true,
      entityType: true,
      status: true,
      incorporationDate: true,
      homeCurrency: true,
      paidUpCapitalCents: true,
      issuedCapitalCents: true,
      financialYearEndDay: true,
      financialYearEndMonth: true,
      lastAgmDate: true,
    },
  });
  if (!company) throw new NotFoundError("Company not found.");
  const [address, officers, holders, primary, firm, details] = await Promise.all([
    db.companyAddress.findFirst({
      where: { companyId: company.id, addressType: "REGISTERED_OFFICE", isCurrent: true },
      select: { fullAddress: true },
    }),
    db.companyOfficer.findMany({
      where: { companyId: company.id, ...inOfficeWhere() },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        role: true,
        idNumberPrefix: true,
        idNumberLast4: true,
        nationality: true,
        address: true,
        appointmentDate: true,
      },
    }),
    db.companyShareholder.findMany({
      where: { companyId: company.id, isCurrent: true },
      orderBy: { name: "asc" },
      select: { id: true, contactId: true, shareholderType: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, address: true, name: true, shareClass: true, numberOfShares: true, percentageHeld: true },
    }),
    db.companyContact.findFirst({
      where: { companyId: company.id, isPrimary: true, deletedAt: null },
      select: { contactId: true },
    }),
    getWorkspaceFirm(ctx.workspaceId),
    loadCompanyDetails(ctx, company.id),
  ]);
  const holderContactIds = holders.flatMap((holder) => (holder.contactId ? [holder.contactId] : []));
  const companyContacts = holderContactIds.length
    ? await db.contact.findMany({ where: { id: { in: holderContactIds }, contactType: "CORPORATE" }, select: { id: true, corporateUen: true } })
    : [];
  const uens = new Map(companyContacts.map((contact) => [contact.id, contact.corporateUen]));
  const contactRow = primary ? await loadPreviewContact(ctx, primary.contactId) : null;
  return {
    company: {
      name: company.name,
      uen: company.uen,
      entityType: company.entityType,
      status: company.status,
      incorporationDate: company.incorporationDate,
      registeredAddress: address?.fullAddress ?? null,
      homeCurrency: company.homeCurrency,
      paidUpCapitalCents: company.paidUpCapitalCents === null ? null : Number(company.paidUpCapitalCents),
      issuedCapitalCents: company.issuedCapitalCents === null ? null : Number(company.issuedCapitalCents),
      financialYearEndDay: company.financialYearEndDay,
      financialYearEndMonth: company.financialYearEndMonth,
      lastAgmDate: company.lastAgmDate,
      details,
      officers: officers.map((o) => ({
        id: o.id,
        name: o.name,
        role: o.role,
        identificationPrefix: o.idNumberPrefix,
        identificationLast4: o.idNumberLast4,
        nationality: o.nationality,
        address: o.address,
        appointmentDate: o.appointmentDate,
      })),
      shareholders: holders.map((h) => ({
        id: h.id,
        identificationType: h.identificationType,
        identificationPrefix: h.idNumberPrefix,
        identificationLast4: h.idNumberLast4,
        address: h.address,
        isCorporate: h.shareholderType === "CORPORATE" || uens.has(h.contactId ?? ""),
        uen: uens.get(h.contactId ?? "") ?? null,
        name: h.name,
        shareClass: h.shareClass,
        shares: Number(h.numberOfShares),
        percentage: h.percentageHeld === null ? null : Number(h.percentageHeld),
      })),
    },
    contact: contactRow,
    firmName: firm.name,
    firmAddress: firm.address,
    firmUen: firm.uen,
  };
}
