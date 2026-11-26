import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { rosterSchema } from "./schemas";
import { pickRosterCell } from "./pick-roster-cell";

// Services page: one row per live company, one column per active service family, each cell the company's service in that family.
export async function getServicesRoster(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(rosterSchema, input);
  await requirePermission(ctx, "services", "read");
  const scoped = getScopedDb(ctx);
  const [companies, families] = await Promise.all([
    scoped.company.findMany({
      where: { deletedAt: null },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: args.limit,
      select: { id: true, name: true },
    }),
    scoped.serviceFamily.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, displayColor: true },
    }),
  ]);
  const services = await scoped.clientService.findMany({
    where: { companyId: { in: companies.map((c) => c.id) }, deletedAt: null },
    select: { id: true, companyId: true, serviceVariantId: true, serviceName: true, status: true },
  });
  const variants = await scoped.serviceVariant.findMany({
    where: { id: { in: [...new Set(services.map((s) => s.serviceVariantId))] } },
    select: { id: true, familyId: true },
  });
  const familyByVariant = new Map(variants.map((v) => [v.id, v.familyId]));
  const rows = companies.map((company) => {
    const mine = services.filter((s) => s.companyId === company.id);
    const cells: Record<string, ReturnType<typeof pickRosterCell<(typeof mine)[number]>>> = {};
    for (const family of families) {
      const inFamily = mine.filter((s) => familyByVariant.get(s.serviceVariantId) === family.id);
      cells[family.id] = pickRosterCell(inFamily);
    }
    return { companyId: company.id, companyName: company.name, cells };
  });
  return { families, rows };
}
