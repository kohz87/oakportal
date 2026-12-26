import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { requirePersonWriter } from "../require-person-writer";

// Clearing is for owners: a signed-in person who may delete templates and sections and empty the recycle bin, which of the built-in roles only Admin holds.
export async function assertMayClear(ctx: Ctx): Promise<void> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "delete");
  await requirePermission(ctx, "partials", "delete");
  await requirePermission(ctx, "bin", "delete");
}
