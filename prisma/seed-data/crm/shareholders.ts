import { COMPANY_SEEDS } from "./companies-data";
import type { SeedDb } from "./types";

// Share capital and shareholders per company. Natural keys: company + shareClass (capital), company + name (holder).
export async function seedShareholders(db: SeedDb, workspaceId: string): Promise<void> {
  for (const seed of COMPANY_SEEDS) {
    const company = await db.company.findUnique({
      where: { workspaceId_uen: { workspaceId, uen: seed.uen } },
      select: { id: true },
    });
    if (!company) throw new Error("Seed bug: company " + seed.uen + " not seeded");
    const totalShares = seed.holders.reduce((sum, [, shares]) => sum + shares, 0);
    const capital = {
      numberOfShares: BigInt(totalShares),
      parValue: "1.0000",
      totalValueCents: BigInt(seed.paidUp) * BigInt(100),
      currency: "SGD",
      isPaidUp: true,
    };
    const capitalRow = await db.shareCapital.findFirst({
      where: { workspaceId, companyId: company.id, shareClass: "ORDINARY" },
      select: { id: true },
    });
    if (capitalRow) {
      await db.shareCapital.update({ where: { id: capitalRow.id }, data: capital });
    } else {
      await db.shareCapital.create({ data: { workspaceId, companyId: company.id, shareClass: "ORDINARY", ...capital } });
    }

    for (const [name, shares, percent] of seed.holders) {
      const contact = await db.contact.findFirst({
        where: { workspaceId, fullName: name, deletedAt: null },
        select: { id: true },
      });
      const fields = {
        contactId: contact?.id ?? null,
        shareholderType: name.includes("Pte.") ? ("CORPORATE" as const) : ("INDIVIDUAL" as const),
        shareClass: "ORDINARY",
        numberOfShares: BigInt(shares),
        percentageHeld: percent,
        currency: "SGD",
        isCurrent: true,
      };
      const existing = await db.companyShareholder.findFirst({
        where: { workspaceId, companyId: company.id, name },
        select: { id: true },
      });
      if (existing) {
        await db.companyShareholder.update({ where: { id: existing.id }, data: fields });
      } else {
        await db.companyShareholder.create({ data: { workspaceId, companyId: company.id, name, ...fields } });
      }
    }
  }
}
