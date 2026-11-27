import type { Metadata } from "next";
import { ButtonLink, Card, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { getBackupLockStatus } from "@/server/backups/lock/get-backup-lock-status";
import { oakcloudImportEnabled } from "@/lib/env/oakcloud-import-enabled";
import { getBackupSchedule } from "@/server/backups/get-backup-schedule";
import { listWorkspaceBackups } from "@/server/backups/list-workspace-backups";
import { NewBackupButton } from "./_components/NewBackupButton";
import { BackupLockCard } from "./_components/lock/BackupLockCard";
import { BackupsTable } from "./_components/BackupsTable";
import { RestorePreviewPanel } from "./_components/RestorePreviewPanel";
import { ScheduleForm } from "./_components/ScheduleForm";
import { backupRows } from "./_lib/backup-rows";
import { GRID_MIN_300 } from "./_lib/grid-min-style";
import { nextRunText } from "./_lib/next-run-text";
import { restoreOptions } from "./_lib/restore-options";
import { scheduleFormValues } from "./_lib/schedule-form-values";

export const metadata: Metadata = { title: "Backup and restore · Oakportal" };

// Workspace backups: the backup password, make and download them, a schedule, a restore preview, and the list.
export default async function Page() {
  const ctx = await requireCtx();
  let backups: Awaited<ReturnType<typeof listWorkspaceBackups>>;
  let schedule: Awaited<ReturnType<typeof getBackupSchedule>>;
  let lock: Awaited<ReturnType<typeof getBackupLockStatus>>;
  try {
    [backups, schedule, lock] = await Promise.all([
      listWorkspaceBackups(ctx),
      getBackupSchedule(ctx),
      getBackupLockStatus(ctx),
    ]);
  } catch (err) {
    if (err instanceof PermissionError) return <EmptyState title="You cannot view backups." />;
    throw err;
  }
  const rows = backupRows(backups);
  return (
    <>
      <PageHead
        breadcrumb="Setup · System"
        title="Backup and restore"
        subtitle="A workspace backup holds every record, template, setting and stored file in this workspace"
        actions={
          <>
            {oakcloudImportEnabled() ? <ButtonLink href="/setup/backup/import" variant="default">Import from Oakcloud</ButtonLink> : null}
            <NewBackupButton />
          </>
        }
      />
      <div className="grid" style={GRID_MIN_300}>
        <BackupLockCard status={lock} />
        <Card
          title="Scheduled backups"
          subtitle={nextRunText(schedule?.isEnabled ?? false, schedule?.nextRunAt ?? null)}
        >
          <ScheduleForm initial={scheduleFormValues(schedule)} />
        </Card>
        <Card title="Restore preview" subtitle="Compare a backup with the live workspace. Nothing is changed.">
          <RestorePreviewPanel options={restoreOptions(backups)} />
        </Card>
      </div>
      <section className="card">
        <BackupsTable rows={rows} />
        <span className="foot-note">Newest first. Last backup taken {rows[0] ? rows[0].created : "never"}.</span>
      </section>
    </>
  );
}
