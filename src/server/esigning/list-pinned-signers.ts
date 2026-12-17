import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface PinnedSigner {
  contactId: string;
  name: string;
  email: string;
  address: string;
}

// The people pinned for quick selection in the new-envelope wizard, with each one's main email. A pin whose contact is archived, or whose contact
// has no email, is left out. Three queries however many people are pinned.
export async function listPinnedSigners(ctx: Ctx): Promise<PinnedSigner[]> {
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "contacts", "read");
  const db = getScopedDb(ctx);
  const pins = await db.esigningPinnedSigner.findMany({ select: { contactId: true } });
  if (pins.length === 0) return [];
  const contactIds = pins.map((pin) => pin.contactId);
  const contacts = await db.contact.findMany({
    where: { id: { in: contactIds }, deletedAt: null },
    select: { id: true, fullName: true, fullAddress: true },
  });
  // The main email comes first for each contact: the one marked primary, else the first in display order.
  const details = await db.contactDetail.findMany({
    where: { contactId: { in: contactIds }, detailType: "EMAIL", deletedAt: null },
    orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
    select: { contactId: true, value: true },
  });
  const mainEmail = new Map<string, string>();
  for (const detail of details) {
    if (detail.contactId !== null && !mainEmail.has(detail.contactId)) mainEmail.set(detail.contactId, detail.value);
  }
  return contacts
    .filter((contact) => mainEmail.has(contact.id))
    .map((contact) => ({ contactId: contact.id, name: contact.fullName, email: mainEmail.get(contact.id) ?? "", address: contact.fullAddress ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
