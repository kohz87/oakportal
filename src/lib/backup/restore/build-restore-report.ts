import { credentialNotices } from "./credentials/credential-notices";
import type { CredentialSummary } from "./credentials/credential-types";
import type { RestoreModelCount, RestoreReport, RestoreRun } from "./restore-types";
import { shownCode } from "@/lib/labels/shown-code";

// The report of a finished restore: totals, what was left empty and the notices to show.
export function buildRestoreReport(
  run: RestoreRun,
  models: RestoreModelCount[],
  secrets: { kept: number; leftEmpty: number },
  users: { cleared: number; skipped: number },
  filesRemoved: number,
  credentials: CredentialSummary,
): RestoreReport {
  const notices = ["Roles, permissions, memberships and the audit history were kept as they are.", ...credentialNotices(credentials)];
  const missing = run.archive.missingFileIds.size;
  if (missing > 0) {
    notices.push(missing + " stored files were already missing or damaged on disk when the backup was made; their records are restored, the backup has no copy of the files.");
  }
  if (run.upgrade) notices.push(...run.upgrade.notices);
  const cleared = models.filter((entry) => run.archive.absentModels.includes(entry.model) && entry.removed > 0);
  if (run.upgrade && cleared.length > 0) {
    notices.push(
      "These records did not exist when the backup was made, so the current ones were cleared, as the backup holds none: " +
        cleared.map((entry) => shownCode(entry.model) + " (" + entry.removed + ")").join(", ") + ". They are in the safety backup.",
    );
  }
  if (secrets.leftEmpty > 0) {
    notices.push(secrets.leftEmpty + " client links or message bodies could not be recovered (backups never keep them). Send the link again where one is needed.");
  }
  if (users.cleared > 0 || users.skipped > 0) {
    notices.push("The backup names people whose accounts no longer exist: " + users.cleared + " links cleared, " + users.skipped + " rows skipped.");
  }
  return {
    backupId: run.backup.id,
    backupName: run.backup.name,
    safetyBackupId: run.safety.id,
    safetyBackupName: run.safety.name,
    rowsRemoved: models.reduce((sum, entry) => sum + entry.removed, 0),
    rowsRestored: models.reduce((sum, entry) => sum + entry.restored, 0),
    filesRemoved,
    filesRestored: run.archive.fileCount,
    models,
    secretsKept: secrets.kept,
    secretsLeftEmpty: secrets.leftEmpty,
    accountRefsCleared: users.cleared,
    rowsSkipped: users.skipped,
    notices,
  };
}
