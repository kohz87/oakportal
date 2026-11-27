import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { PermissionResource } from "@/lib/permissions/resources";

// Same rule as the history tabs: audit read, or read on the record's own resource.
export async function requireHistoryExportAccess(ctx: Ctx, resource: PermissionResource, noun: string): Promise<void> {
  const allowed = (await hasPermission(ctx, "audit", "read")) || (await hasPermission(ctx, resource, "read"));
  if (!allowed) throw new PermissionError("You do not have permission to export the history of " + noun + ".");
}
