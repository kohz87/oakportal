import { ValidationError } from "@/lib/errors";
import type { MigrationRelation } from "./restore-preview-types";

// A backup that is not from this migration or an earlier one this database applied (with only safe-to-cross migrations since) is refused, with the reason.
export function refuseBackupMigration(relation: MigrationRelation, backup: string | null, current: string | null, blockedBy: string | null = null): void {
  if (relation === "same" || relation === "older") return;
  const where = "(database " + (backup ?? "unknown") + "; this installation is on " + (current ?? "unknown") + ")";
  if (relation === "gap") {
    throw new ValidationError(
      "This backup was made before the database change " + (blockedBy ?? "unknown") + " " + where +
        ", which changes existing records, so rows restored from before it would be wrong. It cannot be restored here.",
    );
  }
  if (relation === "newer") {
    throw new ValidationError("This backup was made on a newer version of Oakportal " + where + ", so it cannot be restored here. Update Oakportal first.");
  }
  throw new ValidationError("This backup was made on a different, unrecognised version of Oakportal " + where + ", so it cannot be restored here.");
}
