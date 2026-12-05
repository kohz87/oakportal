import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getUpdateChecker } from "@/lib/version/get-update-checker";
import type { UpdateCheck } from "@/lib/version/update-check-types";
import { requirePersonActor } from "@/server/workspace-settings/require-person-actor";

// "Check now" on the About page. Needs the permission that guards saving Workspace settings. The checker allows one real
// request a minute; a press inside that minute gets the last answer back, with fresh false.
export async function checkUpdatesNow(ctx: Ctx): Promise<{ check: UpdateCheck | null; fresh: boolean }> {
  requirePersonActor(ctx);
  await requirePermission(ctx, "workspace", "update");
  return getUpdateChecker().checkNow();
}
