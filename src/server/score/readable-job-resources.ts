import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { PermissionResource } from "@/lib/permissions/resources";

// Which of these job resources the person may read. "ask" (their own questions) is always allowed; any other resource
// needs its read permission, and a name that is not a permission resource is not readable.
export async function readableJobResources(ctx: Ctx, resources: readonly string[]): Promise<Set<string>> {
  const readable = new Set<string>();
  for (const resource of new Set(resources)) {
    if (resource === "ask") {
      readable.add(resource);
      continue;
    }
    try {
      if (await hasPermission(ctx, resource as PermissionResource, "read")) readable.add(resource);
    } catch {
      // not a permission resource: not readable
    }
  }
  return readable;
}
