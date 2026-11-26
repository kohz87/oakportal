import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { normalizeAddress } from "./normalize-address";

export type SharedAddress = {
  address: string;
  companies: { companyId: string; name: string }[];
};

// Current addresses used by two or more live companies, grouped by normalised address text.
export async function listSharedAddresses(ctx: Ctx): Promise<SharedAddress[]> {
  await requirePermission(ctx, "companies", "read");
  const scoped = getScopedDb(ctx);
  const rows = await scoped.companyAddress.findMany({
    where: { isCurrent: true },
    select: { companyId: true, fullAddress: true },
  });
  const groups = new Map<string, { address: string; companyIds: Set<string> }>();
  for (const row of rows) {
    const key = normalizeAddress(row.fullAddress);
    const group = groups.get(key) ?? { address: row.fullAddress, companyIds: new Set<string>() };
    group.companyIds.add(row.companyId);
    groups.set(key, group);
  }
  const shared = [...groups.values()].filter((g) => g.companyIds.size >= 2);
  if (shared.length === 0) return [];

  const companyIds = [...new Set(shared.flatMap((g) => [...g.companyIds]))];
  const companies = await scoped.company.findMany({
    where: { id: { in: companyIds }, deletedAt: null },
    select: { id: true, name: true },
  });
  const nameById = new Map(companies.map((c) => [c.id, c.name]));

  return shared
    .map((g) => ({
      address: g.address,
      companies: [...g.companyIds]
        .filter((id) => nameById.has(id))
        .map((id) => ({ companyId: id, name: nameById.get(id) ?? "" }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((g) => g.companies.length >= 2)
    .sort((a, b) => a.address.localeCompare(b.address));
}
