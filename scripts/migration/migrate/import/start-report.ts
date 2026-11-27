import type { FullBackupManifest } from "@/server/migration-import/oakcloud-backup/manifest-schema";
import type { OakcloudImportReport } from "../report/oakcloud-import-report";
import type { SchemaCheck } from "./check-oakcloud-schema";
import { describeMissingChanges } from "./describe-missing-changes";

// The report before any workspace is copied: what the backup says about itself, and the schema check.
export function startReport(manifest: FullBackupManifest, dryRun: boolean, schemaCheck: SchemaCheck): OakcloudImportReport {
  const warnings: string[] = [];
  if (schemaCheck.missingMigrations.length > 0) {
    const names = schemaCheck.missingMigrations;
    const listed = names.length > 5 ? names.slice(0, 5).join(", ") + " and " + (names.length - 5) + " more" : names.join(", ");
    warnings.push(
      names.length +
        " Oakcloud update(s) this importer knows are not in the backup (an older Oakcloud): " +
        listed +
        ". Its data is brought across as it is; the tables those updates create are read as empty and the columns they add as empty or their default, each named below.",
    );
    warnings.push(...describeMissingChanges(manifest, names));
  }
  warnings.push("Oakcloud leaves the ACRA register and its sync state out of a backup, so none is imported; the ACRA register stays empty until Oakportal's ACRA sync is connected.");
  if (manifest.lockedSecrets > 0) warnings.push(manifest.lockedSecrets + " connector secret(s) are locked in the backup; those connectors cannot be migrated.");
  if (manifest.skippedFiles.length > 0) warnings.push(manifest.skippedFiles.length + " stored file(s) were not included in the backup; rows that need them are reported.");
  const blockers: string[] = [];
  if (schemaCheck.inconsistencies.length > 0) {
    blockers.push(
      "The backup's list of Oakcloud updates does not hold together, so it is not trusted: " +
        schemaCheck.inconsistencies.join("; ") +
        ". Nothing was imported. Make the backup again from Oakcloud.",
    );
  }
  if (schemaCheck.unknownMigrations.length > 0) {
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
    schemaCheck: {
      ok: schemaCheck.ok,
      unknownMigrations: schemaCheck.unknownMigrations,
      missingMigrations: schemaCheck.missingMigrations,
      inconsistencies: schemaCheck.inconsistencies,
    },
    workspaces: [],
    lockedSecrets: manifest.lockedSecrets,
    skippedFiles: manifest.skippedFiles.length,
    blockers,
    warnings,
  };
}
