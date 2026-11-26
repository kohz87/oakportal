// What the scheduled backup job may do: read, create and delete its workspace's backups (system ctx grants).
export const BACKUP_SYSTEM_GRANTS: readonly string[] = ["backup:read", "backup:create", "backup:delete"];
