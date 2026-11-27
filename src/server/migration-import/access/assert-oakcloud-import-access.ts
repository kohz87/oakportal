import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { oakcloudImportEnabled } from "./oakcloud-import-enabled";

// Every import service calls this first. The feature must be switched on, the caller must be a signed-in person in the
// portal (agents, Score and system work are refused), and they need backup:update in the workspace they act in.
export async function assertOakcloudImportAccess(ctx: Ctx): Promise<void> {
  if (!oakcloudImportEnabled()) throw new PermissionError("The Oakcloud import is not switched on for this install.");
  if (ctx.actor !== "person" || ctx.channel !== "portal" || ctx.userId === null) {
    throw new PermissionError("Only a signed-in person can import an Oakcloud backup.");
  }
  await requirePermission(ctx, "backup", "update");
}
