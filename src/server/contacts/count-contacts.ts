import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// How many live contacts the workspace has (the Companies page subtitle).
export async function countContacts(ctx: Ctx): Promise<number> {
  await requirePermission(ctx, "contacts", "read");
  return getScopedDb(ctx).contact.count({ where: { deletedAt: null } });
}
