import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The forms an automation can be for (not in the recycle bin), by name. Reads only.
export async function listFormChoices(ctx: Ctx): Promise<{ id: string; title: string }[]> {
  await requirePermission(ctx, "automations", "read");
  return getScopedDb(ctx).form.findMany({
    where: { deletedAt: null },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    select: { id: true, title: true },
  });
}
