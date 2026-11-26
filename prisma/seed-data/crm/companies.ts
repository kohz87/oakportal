import { COMPANY_SEEDS } from "./companies-data";
import { parseFye } from "./parse-fye";
import { seedDay } from "./seed-day";
import { upsertRegisteredAddress } from "./registered-address";
import type { SeedDb, SeedUserIds } from "./types";

// Upserts the made-up companies by workspaceId + uen, with their registered address.
export async function seedCompanies(db: SeedDb, workspaceId: string, users: SeedUserIds): Promise<void> {
  for (const seed of COMPANY_SEEDS) {
    const ownerUserId = users.get(seed.owner);
    if (!ownerUserId) throw new Error("Seed bug: no user id for owner " + seed.owner);
    const fye = parseFye(seed.fye);
    const capitalCents = BigInt(seed.paidUp) * BigInt(100);
    const fields = {
      name: seed.name,
      status: "LIVE" as const,
      stage: seed.stage,
      riskRating: seed.risk,
      ownerUserId,
      incorporationDate: seedDay(seed.incorporated),
      financialYearEndDay: fye.day,
      financialYearEndMonth: fye.month,
      primarySsicCode: seed.ssic.code,
      primarySsicDescription: seed.ssic.description,
      homeCurrency: "SGD",
      paidUpCapitalCurrency: "SGD",
      paidUpCapitalCents: capitalCents,
      issuedCapitalCurrency: "SGD",
      issuedCapitalCents: capitalCents,
      currentOfficerCount: seed.officers.length,
      currentShareholderCount: seed.holders.length,
      screeningStatus: seed.screening,
    };
    const company = await db.company.upsert({
      where: { workspaceId_uen: { workspaceId, uen: seed.uen } },
      create: { workspaceId, uen: seed.uen, ...fields },
      update: fields,
    });
    await upsertRegisteredAddress(db, workspaceId, company.id, seed.address);
  }
}
