import type { FullBackupManifest } from "@/server/migration-import/oakcloud-backup/manifest-schema";
import type { OakcloudImportReport } from "../report/oakcloud-import-report";
import type { SchemaCheck } from "./check-oakcloud-schema";

// The report before any workspace is copied: what the backup says about itself, and the schema check.
export function startReport(manifest: FullBackupManifest, dryRun: boolean, schemaCheck: SchemaCheck): OakcloudImportReport {
  const warnings: string[] = [];
  if (schemaCheck.missingMigrations.length > 0) {
    warnings.push(
      schemaCheck.missingMigrations.length +
        " Oakcloud update(s) this importer knows are not in the backup (an older Oakcloud); its data is brought across as it is.",
    );
  }
  warnings.push("Oakcloud leaves the ACRA register and its sync state out of a backup, so none is imported; Oakportal's ACRA sync downloads them again.");
  if (manifest.lockedSecrets > 0) warnings.push(manifest.lockedSecrets + " connector secret(s) are locked in the backup; those connectors cannot be migrated.");
  if (manifest.skippedFiles.length > 0) warnings.push(manifest.skippedFiles.length + " stored file(s) were not included in the backup; rows that need them are reported.");
  const blockers: string[] = [];
  if (!schemaCheck.ok) {
    blockers.push(
      "The backup lists Oakcloud update(s) this importer does not know (a newer Oakcloud): " +
        schemaCheck.unknownMigrations.join(", ") +
        ". Nothing was imported. The column map must be regenerated for the newer Oakcloud first.",
    );
  }
  return {
    backupId: manifest.backupId,
    backupName: manifest.name,
    createdAt: manifest.createdAt,
    dryRun,
    schemaCheck: { ok: schemaCheck.ok, unknownMigrations: schemaCheck.unknownMigrations, missingMigrations: schemaCheck.missingMigrations },
    workspaces: [],
    lockedSecrets: manifest.lockedSecrets,
    skippedFiles: manifest.skippedFiles.length,
    blockers,
    warnings,
  };
}
