import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import type { ContactSnapshot } from "@/lib/templates/build-template-data-types";
import { orderForCompany } from "@/lib/contacts/order-for-company";

// The contact's name, primary e-mail and primary phone, or null when the contact is gone.
export async function loadPreviewContact(ctx: Ctx, contactId: string): Promise<ContactSnapshot | null> {
  const db = getScopedDb(ctx);
  const [person, details] = await Promise.all([
    db.contact.findFirst({ where: { id: contactId, deletedAt: null }, select: { fullName: true } }),
    db.contactDetail.findMany({
      where: { contactId, detailType: { in: ["EMAIL", "PHONE"] }, deletedAt: null },
      orderBy: { displayOrder: "asc" },
      select: { detailType: true, value: true, isPrimary: true, companyId: true },
    }),
  ]);
  if (!person) return null;
  const pick = (type: "EMAIL" | "PHONE") => {
    const rows = details.filter((d) => d.detailType === type).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
    // A detail kept for one company is used only when there is no general one.
    return orderForCompany(rows, null)[0]?.value ?? null;
  };
  return { name: person.fullName, email: pick("EMAIL"), phone: pick("PHONE") };
}
