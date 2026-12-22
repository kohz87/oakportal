import { isAllowedEntityType } from "@/server/acra/sync/is-allowed-entity-type";
import { isDeadEntityStatus } from "@/server/acra/sync/is-dead-entity-status";

// The same rule the sync uses to keep a row, applied again to each row the query returns: a struck-off or other-type entity
// (kept in this workspace only because it is a client) never reaches the check, whatever the query did.
export function isRegisterRowKept(row: { entityType: string; entityStatus: string }): boolean {
  return isAllowedEntityType(row.entityType) && !isDeadEntityStatus(row.entityStatus);
}
