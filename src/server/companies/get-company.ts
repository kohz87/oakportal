import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { getCompanySchema } from "./schemas";
import { toPlain } from "./to-plain";
import { withoutIdSecrets } from "./without-id-secrets";

// Loads one live company with its related records. Each child list is a separate scoped query.
export async function getCompany(ctx: Ctx, input: unknown) {
  const { companyId } = parseOrThrow(getCompanySchema, input);
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null } });
  if (!company) throw new NotFoundError("Company not found.");

  const [officers, shareholders, shareCapital, addresses, formerNames, charges, auditor, links, sharePointFolder, notes] =
    await Promise.all([
      db.companyOfficer.findMany({ where: { companyId }, orderBy: [{ isCurrent: "desc" }, { name: "asc" }] }),
      db.companyShareholder.findMany({ where: { companyId }, orderBy: [{ isCurrent: "desc" }, { name: "asc" }] }),
      db.shareCapital.findMany({ where: { companyId }, orderBy: { effectiveDate: "desc" } }),
      db.companyAddress.findMany({ where: { companyId }, orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }] }),
      db.companyFormerName.findMany({ where: { companyId }, orderBy: { effectiveFrom: "desc" } }),
      db.companyCharge.findMany({ where: { companyId }, orderBy: { registrationDate: "desc" } }),
      db.companyAuditor.findFirst({ where: { companyId } }),
      db.companyContact.findMany({ where: { companyId, deletedAt: null } }),
      db.companySharePointFolder.findFirst({ where: { companyId } }),
      db.noteTab.findMany({ where: { companyId }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
    ]);

  const contactIds = links.map((link) => link.contactId);
  const [contacts, owners] = await Promise.all([
    contactIds.length === 0
      ? Promise.resolve([])
      : db.contact.findMany({
          where: { id: { in: contactIds } },
          select: { id: true, fullName: true, contactType: true },
        }),
    loadUserNames(ctx, company.ownerUserId ? [company.ownerUserId] : []),
  ]);
  const contactById = new Map(contacts.map((contact) => [contact.id, contact]));

  return toPlain({
    company: { ...company, ownerName: company.ownerUserId ? (owners.get(company.ownerUserId) ?? null) : null },
    officers: officers.map(withoutIdSecrets),
    shareholders: shareholders.map(withoutIdSecrets),
    shareCapital,
    addresses,
    formerNames,
    charges,
    auditor,
    contacts: links.map((link) => ({
      id: link.id,
      relationship: link.relationship,
      isPrimary: link.isPrimary,
      isPoc: link.isPoc,
      contact: contactById.get(link.contactId) ?? null,
    })),
    sharePointFolder,
    notes,
  });
}
