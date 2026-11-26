import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";

// The workspace letterhead, or null when none has been saved yet.
export async function getLetterhead(ctx: Ctx) {
  await requirePermission(ctx, "templates", "read");
  return getScopedDb(ctx).workspaceLetterhead.findFirst({});
}
