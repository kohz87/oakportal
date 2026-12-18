import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { z } from "zod";
import { contactDetailForCompany } from "@/lib/contacts/contact-detail-for-company";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";

export interface PinnedSigner {
  contactId: string;
  name: string;
  email: string;
  address: string;
}

const pinnedSchema = z.object({ companyId: z.string().min(1).max(100).nullable().default(null) });

// The people pinned for quick selection in the new-envelope wizard, each with the email for the envelope's company (else a general one, else one
// kept for another company, which the signer row marks). A pin whose contact is archived, or has no email at all, is left out. Three
// queries however many people are pinned.
export async function listPinnedSigners(ctx: Ctx, input: unknown = {}): Promise<PinnedSigner[]> {
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "contacts", "read");
  const { companyId } = parseOrThrow(pinnedSchema, input);
  const db = getScopedDb(ctx);
  const pins = await db.esigningPinnedSigner.findMany({ select: { contactId: true } });
  if (pins.length === 0) return [];
  const contactIds = pins.map((pin) => pin.contactId);
  const contacts = await db.contact.findMany({
    where: { id: { in: contactIds }, deletedAt: null },
    select: { id: true, fullName: true, fullAddress: true },
  });
  const details = await db.contactDetail.findMany({
    where: { contactId: { in: contactIds }, detailType: "EMAIL", deletedAt: null },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    select: { contactId: true, detailType: true, value: true, companyId: true, isPrimary: true },
  });
  const byContact = new Map<string, typeof details>();
  for (const detail of details) {
    if (detail.contactId !== null) byContact.set(detail.contactId, [...(byContact.get(detail.contactId) ?? []), detail]);
  }
  return contacts
    .filter((contact) => byContact.has(contact.id))
    .map((contact) => ({ contactId: contact.id, name: contact.fullName, email: contactDetailForCompany({ details: byContact.get(contact.id) ?? [] }, "EMAIL", companyId), address: contact.fullAddress ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
