import type { SelectOption } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listCatalog } from "@/server/catalog/list-catalog";

// The active services a client can be given, as "Family · Variant" choices. Empty when this person may not read the catalogue.
export async function loadServiceVariantOptions(ctx: Ctx): Promise<SelectOption[]> {
  try {
    const catalog = await listCatalog(ctx);
    return catalog.families
      .filter((family) => family.isActive && !family.archivedAt)
      .flatMap((family) =>
        family.variants
          .filter((variant) => variant.isActive && !variant.archivedAt)
          .map((variant) => ({ value: variant.id, label: family.name + " · " + variant.name })),
      );
  } catch (err) {
    if (err instanceof PermissionError) return [];
    throw err;
  }
}
