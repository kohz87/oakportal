import { Card } from "@/components/ui";
import type { BackupLockStatus } from "@/server/backups/lock/get-backup-lock-status";
import { formatLockDate } from "../../_lib/format-lock-date";
import { ChangeBackupLockForm } from "./ChangeBackupLockForm";
import { RemoveBackupLockForm } from "./RemoveBackupLockForm";
import { SetBackupLockForm } from "./SetBackupLockForm";

// The backup password card on Setup > Backup. Set, change or remove the lock. Passwords are never shown back.
// The lock is install-wide, and earlier backups keep the password they were made with.
export function BackupLockCard({ status }: { status: BackupLockStatus }) {
  if (!status.locked) {
    return (
      <Card title="Backup password" subtitle="Not set. Backups are not locked.">
        <div className="stack">
          <p className="s">Once a password is set, every backup made after that is encrypted with it.</p>
          <SetBackupLockForm />
        </div>
      </Card>
    );
  }
  return (
    <Card
      title="Backup password"
      subtitle={`Changed ${formatLockDate(status.changedAt)}; every new backup is locked with it`}
    >
      <div className="stack">
        <p className="s">
          Earlier backups keep the password they were made with. A locked backup can be opened with its password alone, offline.
        </p>
        <ChangeBackupLockForm />
        <RemoveBackupLockForm />
      </div>
    </Card>
  );
}
