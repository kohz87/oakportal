import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readBackupManifest } from "@/lib/backup/read-backup-manifest";
import type { BackupManifest } from "@/lib/backup/manifest-schema";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findWorkspaceBackup } from "./find-workspace-backup";
import { restoreBackupSchema } from "./lock/lock-schemas";
import { openBackupForRestore } from "./lock/open-backup-for-restore";
import { countModelRows } from "./count-model-rows";
import { classifyBackupMigration } from "./classify-backup-migration";
import { describeBackupMigration } from "./describe-backup-migration";
import { EXCLUDED_MODELS } from "@/lib/backup/backup-models";
import { REPLACED_MODELS } from "@/lib/backup/restore/restore-model-sets";
import type { RestorePreview } from "./restore-preview-types";

// Compares a backup with the live workspace: row counts per model, stored files and the schema migration.
// Nothing is written. Input: { backupId, password? }; the password is needed only for a locked backup. The restore itself is restoreWorkspaceBackup; this preview comes before it.
export async function previewWorkspaceRestore(ctx: Ctx, input: unknown): Promise<RestorePreview> {
  const data = parseOrThrow(restoreBackupSchema, input);
  await requirePermission(ctx, "backup", "read");
  // A locked file is opened only with the typed password; a plain one needs none.
  const row = await findWorkspaceBackup(ctx, data.backupId);
  const backup = await openBackupForRestore(ctx, data);
  let manifest: BackupManifest;
  try {
    manifest = await readBackupManifest(backup.entries());
  } catch {
    throw new ValidationError("This backup file is damaged or is not an Oakportal workspace backup.");
  } finally {
    await backup.close();
  }
  if (manifest.workspaceId !== ctx.workspaceId) {
    throw new ValidationError("This backup belongs to another workspace.");
  }
  const { relation, current, blockedBy } = await classifyBackupMigration(ctx, manifest.schemaMigration);
  const scoped = getScopedDb(ctx);
  const models: RestorePreview["models"] = [];
  // A model that backups no longer carry (the ACRA mirror, in an older backup) is skipped by the restore, so the preview does not list it.
  for (const model of Object.keys(manifest.models).filter((name) => !EXCLUDED_MODELS.includes(name)).sort()) {
    const inBackup = manifest.models[model] ?? 0;
    const current = await countModelRows(scoped, model);
    models.push({ model, inBackup, current, change: inBackup - current });
  }
  const cleared: RestorePreview["cleared"] = [];
  if (relation === "older") {
    for (const model of REPLACED_MODELS.filter((name) => !(name in manifest.models)).sort()) {
      const count = await countModelRows(scoped, model);
      if (count > 0) cleared.push({ model, current: count });
    }
  }
  const currentFiles = await scoped.storedFile.count({ where: { workspaceBackups: { none: {} } } });
  return {
    backupId: row.id,
    backupName: row.name ?? row.id,
    createdAt: new Date(manifest.createdAt),
    schemaMigration: { backup: manifest.schemaMigration, current, relation, message: describeBackupMigration(relation, manifest.schemaMigration, blockedBy) },
    models,
    cleared,
    files: { inBackup: manifest.files.length, current: currentFiles },
    templateFiles: { inBackup: manifest.templateFiles.length, leftOut: manifest.missingTemplateFiles.length },
  };
}
