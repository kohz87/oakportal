import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { RecordIds } from "@/lib/templates/clear/clear-types";
import { requirePersonWriter } from "../require-person-writer";

// Moving templates or sections to the recycle bin: a signed-in person who may delete each kind that is among them.
export async function assertMayBin(ctx: Ctx, ids: RecordIds): Promise<void> {
  requirePersonWriter(ctx);
  if (ids.templateIds.length > 0) await requirePermission(ctx, "templates", "delete");
  if (ids.sectionIds.length > 0) await requirePermission(ctx, "partials", "delete");
}
