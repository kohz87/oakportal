import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { orderForCompany } from "@/lib/contacts/order-for-company";
import { loadCompanyLabel } from "@/server/contacts/load-company-label";

// The first email of each given contact (the ones the palette already found, so contacts:read was checked), keyed by contact id.
// It is the second line that tells two people with the same name apart.
export async function paletteContactEmails(ctx: Ctx, contactIds: string[]): Promise<Map<string, string>> {
  if (contactIds.length === 0) return new Map();
  const rows = await getScopedDb(ctx).contactDetail.findMany({
    where: { contactId: { in: contactIds }, deletedAt: null, detailType: "EMAIL" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { contactId: true, value: true, companyId: true },
  });
  // The oldest general email; one kept for a company only when there is no general one, said with its company.
  const ordered = orderForCompany(rows, null);
  const labelOf = await loadCompanyLabel(ctx, ordered.map((row) => row.companyId));
  const emails = new Map<string, string>();
  for (const row of ordered) {
    if (row.contactId && !emails.has(row.contactId)) emails.set(row.contactId, row.companyId ? row.value + " · " + labelOf(row.companyId) : row.value);
  }
  return emails;
}
