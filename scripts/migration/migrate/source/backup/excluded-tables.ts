// Tables Oakcloud leaves out of a full backup (src/services/backup/full/database-snapshot.ts).
export const EXCLUDED_TABLES = new Set([
  "_prisma_migrations",
  "system_backups",
  "tenant_backups",
  "acra_entity",
  "acra_sync_state",
]);
