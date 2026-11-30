import type { IntakeApplier } from "./intake-applier";
import { applyStartBackup } from "./apply-start-backup";
import { BACKUP_START_KEY } from "./agency-field-keys";

// An agent's backup proposal. Accepting it starts a backup as the approving person (needs backup:create). Never a restore.
export const startBackupApplier: IntakeApplier = {
  id: "start-backup",
  claimsField: (fieldKey) => fieldKey === BACKUP_START_KEY,
  async apply(ctx, proposal, fields) {
    await applyStartBackup(ctx, proposal, fields);
  },
};
