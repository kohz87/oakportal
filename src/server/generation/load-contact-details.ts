import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { orderForCompany } from "@/lib/contacts/order-for-company";

export type ContactDetails = Map<string, { email: string; phone: string }>;

// Each contact's primary e-mail and phone, by contact id.
export async function loadContactDetails(ctx: Ctx, contactIds: readonly string[]): Promise<ContactDetails> {
  const details: ContactDetails = new Map();
  if (contactIds.length === 0) return details;
  const rows = await getScopedDb(ctx).contactDetail.findMany({
    where: { contactId: { in: [...contactIds] }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
    orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }],
    select: { contactId: true, detailType: true, value: true, companyId: true },
  });
  // A detail kept for one company is used only when there is no general one.
  for (const row of orderForCompany(rows, null)) {
    if (!row.contactId) continue;
    const entry = details.get(row.contactId) ?? { email: "", phone: "" };
    if (row.detailType === "EMAIL" && !entry.email) entry.email = row.value;
    if (row.detailType === "PHONE" && !entry.phone) entry.phone = row.value;
    details.set(row.contactId, entry);
  }
  return details;
}
