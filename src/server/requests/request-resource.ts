import type { PermissionResource } from "@/lib/permissions/resources";

// Document requests are checked against the vault permission. "requests" and "documents" are not in resources.ts yet.
export const REQUEST_RESOURCE: PermissionResource = "vault";
