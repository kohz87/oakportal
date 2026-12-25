import type { AuthorizedRepresentativeSnapshot } from "./representative-types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { contactDetailForCompany } from "@/lib/contacts/contact-detail-for-company";
import { inOfficeWhere } from "@/server/companies/in-office-where";

export type ResolvedSigner = { officerId: string; contactId: string | null; name: string; role: string; email: string | null };

export type ResolvedRepresentatives = {
  representatives: AuthorizedRepresentativeSnapshot[];
  signers: ResolvedSigner[];
};

// Authorised representatives and signers are current officers of the primary company. Their contact email and
// phone are copied now so the agreement keeps them as they were when it was drafted.
export async function resolveRepresentatives(
  ctx: Ctx,
  primaryCompanyId: string,
  representativeOfficerIds: readonly string[],
  signerOfficerIds: readonly string[],
): Promise<ResolvedRepresentatives> {
  await requirePermission(ctx, "companies", "read");
  const wanted = [...new Set([...representativeOfficerIds, ...signerOfficerIds])];
  const scoped = getScopedDb(ctx);
  const officers = await scoped.companyOfficer.findMany({
    where: { id: { in: wanted }, companyId: primaryCompanyId, ...inOfficeWhere() },
    select: { id: true, name: true, role: true, contactId: true },
  });
  if (officers.length !== wanted.length) {
    throw new ValidationError("Choose current officers of the primary company.", {
      representativeOfficerIds: ["Only current officers of the primary company can be chosen."],
    });
  }
  const contactIds = officers.flatMap((officer) => (officer.contactId ? [officer.contactId] : []));
  const details = contactIds.length
    ? await scoped.contactDetail.findMany({
        where: { contactId: { in: contactIds }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
        orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
        select: { contactId: true, detailType: true, value: true, companyId: true, isPrimary: true },
      })
    : [];
  const detailsOf = (contactId: string | null) => (contactId === null ? [] : details.filter((d) => d.contactId === contactId));
  // The primary company's email or phone when they have one, else their Main one (see contactDetailForCompany).
  const contactOf = (contactId: string | null, type: "EMAIL" | "PHONE") => contactDetailForCompany({ details: detailsOf(contactId) }, type, primaryCompanyId) || null;
  const byId = new Map(officers.map((officer) => [officer.id, officer]));
  return {
    representatives: representativeOfficerIds.map((officerId) => {
      const officer = byId.get(officerId)!;
      return {
        id: officer.id,
        name: officer.name,
        role: officer.role,
        email: contactOf(officer.contactId, "EMAIL"),
        phone: contactOf(officer.contactId, "PHONE"),
      };
    }),
    signers: signerOfficerIds.map((officerId) => {
      const officer = byId.get(officerId)!;
      return {
        officerId: officer.id,
        contactId: officer.contactId,
        name: officer.name,
        role: officer.role,
        email: contactOf(officer.contactId, "EMAIL"),
      };
    }),
  };
}
