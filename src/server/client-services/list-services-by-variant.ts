import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { toPlain } from "@/server/companies/to-plain";
import { listServicesByVariantSchema } from "./schemas";

// Live services of one service variant, with the company name for each.
export async function listServicesByVariant(ctx: Ctx, input: unknown) {
  const { serviceVariantId } = parseOrThrow(listServicesByVariantSchema, input);
  await requirePermission(ctx, "services", "read");
  const scoped = getScopedDb(ctx);
  const services = await scoped.clientService.findMany({
    where: { serviceVariantId, deletedAt: null },
    orderBy: [{ startDate: "desc" }, { id: "asc" }],
  });
  const companies = await scoped.company.findMany({
    where: { id: { in: [...new Set(services.map((s) => s.companyId))] } },
    select: { id: true, name: true },
  });
  const nameById = new Map(companies.map((c) => [c.id, c.name]));
  return toPlain(services.map((s) => ({ ...s, companyName: nameById.get(s.companyId) ?? null })));
}
