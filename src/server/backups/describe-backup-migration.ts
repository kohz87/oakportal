import type { MigrationRelation } from "./restore-preview-types";

// The line the preview shows for the backup's schema migration. blockedBy: the first later migration that is not safe to restore across.
export function describeBackupMigration(relation: MigrationRelation, backup: string | null, blockedBy: string | null = null): string {
  const name = backup ?? "none recorded";
  if (relation === "same") return "Same as now";
  if (relation === "older") return "Made on an earlier version (migration " + name + "); it will be upgraded while restoring";
  if (relation === "gap") return "Made on an earlier version (migration " + name + "); it cannot be restored here because of the later migration " + (blockedBy ?? "unknown");
  if (relation === "newer") return "Made on a newer version (migration " + name + "); it cannot be restored here";
  return "Made on an unknown version (migration " + name + "); it cannot be restored here";
}
