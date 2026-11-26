import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import type { ContactSnapshot } from "@/lib/templates/build-template-data-types";

// The contact's name, primary e-mail and primary phone, or null when the contact is gone.
export async function loadPreviewContact(ctx: Ctx, contactId: string): Promise<ContactSnapshot | null> {
  const db = getScopedDb(ctx);
  const [person, details] = await Promise.all([
    db.contact.findFirst({ where: { id: contactId, deletedAt: null }, select: { fullName: true } }),
    db.contactDetail.findMany({
      where: { contactId, detailType: { in: ["EMAIL", "PHONE"] }, deletedAt: null },
      orderBy: { displayOrder: "asc" },
      select: { detailType: true, value: true, isPrimary: true },
    }),
  ]);
  if (!person) return null;
  const pick = (type: "EMAIL" | "PHONE") => {
    const rows = details.filter((d) => d.detailType === type);
    return (rows.find((d) => d.isPrimary) ?? rows[0])?.value ?? null;
  };
  return { name: person.fullName, email: pick("EMAIL"), phone: pick("PHONE") };
}
