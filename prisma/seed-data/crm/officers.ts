import { COMPANY_SEEDS } from "./companies-data";
import { CONTACTS } from "./contacts-data";
import { idNumberFields } from "./id-number-fields";
import { seedDay } from "./seed-day";
import type { SeedDb } from "./types";

// The secretary of the sample companies is a firm with no contact of its own; its number is made up too.
const SECRETARY_ID = { name: "Oaktree Solutions", idType: "UEN", idNumber: "201000456W" } as const;

// Officers per company, in office since its incorporation, with the ID number of the made-up person (documents print both), linked to a contact where the made-up person exists. Natural key: company, name, role.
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
      const person = [...CONTACTS, SECRETARY_ID].find((one) => one.name === name);
      const fields = { contactId: contact?.id ?? null, isCurrent: true, appointmentDate: seedDay(seed.incorporated), ...(person ? idNumberFields(person) : {}) };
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
