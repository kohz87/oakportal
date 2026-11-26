import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The workspace's reusable option lists, by name.
export async function listOptionPresets(ctx: Ctx) {
  await requirePermission(ctx, "forms", "read");
  return getScopedDb(ctx).formOptionPreset.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, isProtected: true, optionCount: true, options: true, updatedAt: true },
  });
}
