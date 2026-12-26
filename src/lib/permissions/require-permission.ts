import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { shownCode } from "@/lib/labels/shown-code";
import { hasPermission } from "./has-permission";
import type { PermissionResource } from "./resources";
import type { PermissionActionInput } from "./to-permission-action";

export async function requirePermission(
  ctx: Ctx,
  resource: PermissionResource,
  action: PermissionActionInput,
): Promise<void> {
  // A ctx with roleId null passes only for the grants its makeSystemCtx gave it (see hasPermission).
  if (await hasPermission(ctx, resource, action)) return;
  throw new PermissionError("You do not have permission to " + String(action).toLowerCase() + " " + shownCode(resource) + ".");
}
