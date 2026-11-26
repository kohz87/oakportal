import { parseSgAddress } from "./parse-sg-address";
import type { SeedDb } from "./types";

export async function upsertRegisteredAddress(db: SeedDb, workspaceId: string, companyId: string, fullAddress: string): Promise<void> {
  const a = parseSgAddress(fullAddress);
  const fields = {
    addressType: "REGISTERED_OFFICE" as const,
    block: a.block,
    streetName: a.streetName,
    level: a.level,
    unit: a.unit,
    postalCode: a.postalCode,
    country: "SINGAPORE",
    fullAddress: a.fullAddress,
    isCurrent: true,
  };
  const existing = await db.companyAddress.findFirst({
    where: { workspaceId, companyId, addressType: "REGISTERED_OFFICE" },
    select: { id: true },
  });
  if (existing) {
    await db.companyAddress.update({ where: { id: existing.id }, data: fields });
  } else {
    await db.companyAddress.create({ data: { workspaceId, companyId, ...fields } });
  }
}
