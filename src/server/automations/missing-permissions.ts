import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { PermissionResource } from "@/lib/permissions/resources";
import type { PermissionActionInput } from "@/lib/permissions/to-permission-action";
import { PERMISSION_PLAIN } from "./automation-labels";

// One plain sentence for each permission the person turning the automation on lacks ("You need permission to change contacts ...").
export async function missingPermissions(ctx: Ctx, needed: readonly (readonly [PermissionResource, PermissionActionInput])[], label: string): Promise<string[]> {
  const problems: string[] = [];
  for (const [resource, action] of needed) {
    if (await hasPermission(ctx, resource, action)) continue;
    const key = resource + ":" + action;
    problems.push("You need permission to " + (PERMISSION_PLAIN[key] ?? resource) + " to turn on " + label + ".");
  }
  return problems;
}
