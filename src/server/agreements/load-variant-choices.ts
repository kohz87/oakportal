import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Live services that have a scope of work, as "Family · Service" labels for the agreement form.
export async function loadVariantChoices(ctx: Ctx): Promise<{ id: string; label: string }[]> {
  const scoped = getScopedDb(ctx);
  const variants = await scoped.serviceVariant.findMany({
    where: { deletedAt: null, isActive: true, sowPartialId: { not: null } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });
  if (variants.length === 0) return [];
  const families = await scoped.serviceFamily.findMany({
    where: { id: { in: [...new Set(variants.map((variant) => variant.familyId))] } },
    select: { id: true, name: true },
  });
  const names = new Map(families.map((family) => [family.id, family.name]));
  return variants.map((variant) => ({ id: variant.id, label: (names.get(variant.familyId) ?? "") + " · " + variant.name }));
}
