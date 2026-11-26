// Identity admin — raw client sanctioned by CONTRACTS §2
import type { PermissionAction } from "@/generated/prisma/client";
import type { PermissionResource } from "@/lib/permissions/resources";
import type { Grant } from "./grant-keys";

// "companies:READ" back into its resource and action.
export function splitGrantKey(key: string): Grant {
  const [resource = "", action = ""] = key.split(":");
  return { resource: resource as PermissionResource, action: action as PermissionAction };
}
