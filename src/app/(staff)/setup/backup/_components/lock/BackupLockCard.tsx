import { Card, Pill } from "@/components/ui";
import type { BackupLockStatus } from "@/server/backups/lock/get-backup-lock-status";
import { formatLockDate } from "../../_lib/format-lock-date";
import { BackupLockDialog } from "./BackupLockDialog";

// The backup password card on Setup > Backup: a subtitle and one button; the forms open in a dialog. The lock is
// install-wide, and earlier backups keep the password they were made with.
export function BackupLockCard({ status }: { status: BackupLockStatus }) {
  const subtitle = status.locked
    ? `Changed ${formatLockDate(status.changedAt)}; every new backup is locked with it`
    : "Not set. Backups are not locked.";
  return (
    <Card title="Backup password" subtitle={subtitle} actions={status.locked ? undefined : <Pill tone="amber">No password</Pill>}>
      <BackupLockDialog locked={status.locked} />
    </Card>
  );
}
