import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { REQUEST_RESOURCE } from "./request-resource";
import { orderForCompany } from "@/lib/contacts/order-for-company";
import { loadCompanyLabel } from "@/server/contacts/load-company-label";

export interface RequestContact {
  contactId: string;
  name: string;
  email: string;
  /** Set when the email is one kept for another company only. */
  emailCompany?: string;
}

// The people linked to a company who have an email address, sorted by name. Read-only.
export async function listRequestContacts(ctx: Ctx, companyId: string): Promise<RequestContact[]> {
  await requirePermission(ctx, REQUEST_RESOURCE, "read");
  const scoped = getScopedDb(ctx);
  const links = await scoped.companyContact.findMany({
    where: { companyId, deletedAt: null },
    select: { contactId: true },
  });
  const contactIds = [...new Set(links.map((link) => link.contactId))];
  if (contactIds.length === 0) return [];
  const contacts = await scoped.contact.findMany({
    where: { id: { in: contactIds }, isActive: true },
    select: { id: true, fullName: true },
  });
  const details = await scoped.contactDetail.findMany({
    where: { contactId: { in: contactIds }, detailType: "EMAIL", deletedAt: null },
    select: { contactId: true, value: true, companyId: true },
    orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }],
  });
  const emailOf = new Map<string, { value: string; companyId: string | null }>();
  for (const detail of orderForCompany(details, companyId)) {
    const value = detail.value.trim();
    if (detail.contactId && value.includes("@") && !emailOf.has(detail.contactId)) {
      emailOf.set(detail.contactId, { value, companyId: detail.companyId });
    }
  }
  const otherOf = (tied: string | null) => (tied && tied !== companyId ? tied : null);
  const labelOf = await loadCompanyLabel(ctx, [...emailOf.values()].map((item) => otherOf(item.companyId)));
  const result: RequestContact[] = [];
  for (const contact of contacts) {
    const email = emailOf.get(contact.id);
    if (!email) continue;
    const other = otherOf(email.companyId);
    result.push({ contactId: contact.id, name: contact.fullName, email: email.value, ...(other ? { emailCompany: labelOf(other) } : {}) });
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}
