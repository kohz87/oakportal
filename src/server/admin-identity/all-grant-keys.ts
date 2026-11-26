// Identity admin — raw client sanctioned by CONTRACTS §2
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";
import { PERMISSION_ACTION_ORDER, grantKey } from "./grant-keys";

// Every resource and action pair a role can hold.
export function allGrantKeys(): string[] {
  return PERMISSION_RESOURCES.flatMap((resource) => PERMISSION_ACTION_ORDER.map((action) => grantKey(resource, action)));
}
