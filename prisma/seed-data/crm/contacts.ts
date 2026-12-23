import { companyUenByKey } from "./companies-data";
import { CONTACTS } from "./contacts-data";
import { upsertContactDetail } from "./contact-detail-upsert";
import { upsertContact } from "./contact-upsert";
import type { SeedDb } from "./types";

// Upserts contacts by their primary email, then the email and phone details and company links. A company's first person is its primary
// contact, whom letters are addressed to, unless it has one already.
export async function seedContacts(db: SeedDb, workspaceId: string): Promise<void> {
  for (const seed of CONTACTS) {
    const contactId = await upsertContact(db, workspaceId, seed);
    await upsertContactDetail(db, workspaceId, contactId, "EMAIL", seed.email, true);
    await upsertContactDetail(db, workspaceId, contactId, "PHONE", seed.phone, false);
    for (const key of seed.companies) {
      const company = await db.company.findUnique({
        where: { workspaceId_uen: { workspaceId, uen: companyUenByKey(key) } },
        select: { id: true },
      });
      if (!company) throw new Error("Seed bug: company " + key + " not seeded");
      const isPrimary = !seed.corporate && (await db.companyContact.count({ where: { workspaceId, companyId: company.id, isPrimary: true, deletedAt: null } })) === 0;
      await db.companyContact.upsert({
        where: { workspaceId_companyId_contactId_relationship: { workspaceId, companyId: company.id, contactId, relationship: "Contact" } },
        create: { workspaceId, companyId: company.id, contactId, relationship: "Contact", isPrimary },
        update: isPrimary ? { isPrimary } : {},
      });
    }
  }
}
