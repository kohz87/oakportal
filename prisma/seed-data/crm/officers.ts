import { COMPANY_SEEDS } from "./companies-data";
import type { SeedDb } from "./types";

// Officers per company, linked to a contact where the made-up person exists. Natural key: company, name, role.
export async function seedOfficers(db: SeedDb, workspaceId: string): Promise<void> {
  for (const seed of COMPANY_SEEDS) {
    const company = await db.company.findUnique({
      where: { workspaceId_uen: { workspaceId, uen: seed.uen } },
      select: { id: true },
    });
    if (!company) throw new Error("Seed bug: company " + seed.uen + " not seeded");
    for (const [name, role] of seed.officers) {
      const officerRole = role === "Director" ? "DIRECTOR" : "SECRETARY";
      const contact = await db.contact.findFirst({
        where: { workspaceId, fullName: name, deletedAt: null },
        select: { id: true },
      });
      const fields = { contactId: contact?.id ?? null, isCurrent: true };
      const existing = await db.companyOfficer.findFirst({
        where: { workspaceId, companyId: company.id, name, role: officerRole },
        select: { id: true },
      });
      if (existing) {
        await db.companyOfficer.update({ where: { id: existing.id }, data: fields });
      } else {
        await db.companyOfficer.create({
          data: { workspaceId, companyId: company.id, name, role: officerRole, ...fields },
        });
      }
    }
  }
}
