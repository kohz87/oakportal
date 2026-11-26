import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listCatalogSchema } from "./schemas";
import { loadRuleLinks } from "./load-rule-links";
import { toServiceFamilyDto } from "./to-service-family-dto";
import { toServiceVariantDto } from "./to-service-variant-dto";

// Families with their variants and live rule links. Archived rows are left out unless includeArchived is set.
export async function listCatalog(ctx: Ctx, input: unknown = {}) {
  const { includeArchived } = parseOrThrow(listCatalogSchema, input);
  await requirePermission(ctx, "catalog", "read");
  const scoped = getScopedDb(ctx);
  const live = includeArchived ? {} : { deletedAt: null };
  const families = await scoped.serviceFamily.findMany({
    where: live,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });
  const variants = await scoped.serviceVariant.findMany({
    where: { familyId: { in: families.map((family) => family.id) }, ...live },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });
  const links = await loadRuleLinks(ctx, variants.map((variant) => variant.id));
  const dtos = families.map((family) =>
    toServiceFamilyDto(
      family,
      variants
        .filter((variant) => variant.familyId === family.id)
        .map((variant) =>
          toServiceVariantDto(variant, links.filter((link) => link.serviceVariantId === variant.id)),
        ),
    ),
  );
  return { families: dtos, total: dtos.length };
}
