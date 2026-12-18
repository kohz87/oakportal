import type { Ctx } from "@/lib/ctx/types";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getContactSchema } from "./schemas";

// One live contact with its details and the companies it is linked to (with roles).
export async function getContact(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "read");
  const { contactId } = parseOrThrow(getContactSchema, input);
  const db = getScopedDb(ctx);
  const contact = await db.contact.findFirst({ where: { id: contactId, deletedAt: null } });
  if (!contact) throw new NotFoundError("Contact not found.");
  const details = await db.contactDetail.findMany({
    where: { contactId, deletedAt: null },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });
  const links = await db.companyContact.findMany({ where: { contactId, deletedAt: null }, orderBy: { createdAt: "asc" } });
  // The linked companies, and any other a detail is tied to.
  const companyIds = [...new Set([...links.map((link) => link.companyId), ...details.flatMap((detail) => (detail.companyId ? [detail.companyId] : []))])];
  // Company names are shown only to people who may read companies.
  const canReadCompanies = await hasPermission(ctx, "companies", "read");
  const companies =
    !canReadCompanies || companyIds.length === 0
      ? []
      : await db.company.findMany({ where: { id: { in: companyIds }, deletedAt: null }, select: { id: true, name: true, uen: true } });
  const companyById = new Map(companies.map((company) => [company.id, company]));
  return {
    contact: {
      id: contact.id,
      contactType: contact.contactType,
      firstName: contact.firstName,
      lastName: contact.lastName,
      fullName: contact.fullName,
      alias: contact.alias,
      identificationType: contact.identificationType,
      idNumberMasked: maskIdNumber(contact.idNumberPrefix, contact.idNumberLast4, contact.idNumberEncrypted !== null),
      nationality: contact.nationality,
      dateOfBirth: contact.dateOfBirth,
      gender: contact.gender,
      corporateName: contact.corporateName,
      corporateUen: contact.corporateUen,
      fullAddress: contact.fullAddress,
      isActive: contact.isActive,
      createdAt: contact.createdAt,
      updatedAt: contact.updatedAt,
    },
    details: details.map((detail) => ({
      id: detail.id,
      detailType: detail.detailType,
      value: detail.value,
      label: detail.label,
      purposes: detail.purposes,
      description: detail.description,
      isPrimary: detail.isPrimary,
      isPoc: detail.isPoc,
      companyId: detail.companyId,
    })),
    // The names of the companies the details are tied to; empty without companies read.
    detailCompanies: companies.map((company) => ({ id: company.id, name: company.name })),
    companies: links.flatMap((link) => {
      const company = companyById.get(link.companyId);
      if (!company) return [];
      return [{
        linkId: link.id,
        companyId: company.id,
        name: company.name,
        uen: company.uen,
        relationship: link.relationship,
        isPrimary: link.isPrimary,
        isPoc: link.isPoc,
      }];
    }),
  };
}
