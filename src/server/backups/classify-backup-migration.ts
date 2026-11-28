import type { Ctx } from "@/lib/ctx/types";
import { firstUnsafeMigration } from "@/lib/backup/restore/safe-migrations";
import { readAppliedMigrations } from "./read-applied-migrations";
import { readSchemaMigration } from "./read-schema-migration";
import type { MigrationRelation } from "./restore-preview-types";

// How a backup's schema migration relates to this installation's. "older": the backup's migration is one this database has applied,
// a later one exists and every migration in between is on the safe-to-cross list, so its rows can be upgraded. "gap": older, but a
// migration in between is not on that list (blockedBy names the first), so it is refused. "newer": it sorts after the current one.
// "unknown": it cannot be placed (no migration recorded, not one this database applied, or the current one cannot be read).
// Migration names start with a timestamp.
export async function classifyBackupMigration(ctx: Ctx, backup: string | null): Promise<{ relation: MigrationRelation; current: string | null; blockedBy: string | null }> {
  const current = await readSchemaMigration(ctx);
  if (backup === null || current === null) return { relation: "unknown", current, blockedBy: null };
  if (backup === current) return { relation: "same", current, blockedBy: null };
  if (backup > current) return { relation: "newer", current, blockedBy: null };
  const applied = await readAppliedMigrations(ctx);
  if (!applied.includes(backup)) return { relation: "unknown", current, blockedBy: null };
  const blockedBy = firstUnsafeMigration(applied, backup, current);
  return { relation: blockedBy ? "gap" : "older", current, blockedBy };
}
