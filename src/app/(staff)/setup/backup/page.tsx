import type { Metadata } from "next";
import { ButtonLink, Card, DeferredControl, EmptyState, PageHead, Pill } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { splitSurplusBackups } from "@/lib/backup/schedule/split-surplus-backups";
import { PermissionError } from "@/lib/errors";
import { loadJobStatuses } from "@/server/home/load-job-statuses";
import { loadBackupNotices } from "@/server/home/load-backup-notices";
import { loadSystemNotices } from "@/server/home/load-system-notices";
import { SystemNoticeStrip } from "../../_shared/SystemNoticeStrip";
import { getBackupLockStatus } from "@/server/backups/lock/get-backup-lock-status";
import { oakcloudImportEnabled } from "@/lib/env/oakcloud-import-enabled";
import { getBackupSchedule } from "@/server/backups/get-backup-schedule";
import { listWorkspaceBackups } from "@/server/backups/list-workspace-backups";
import { NewBackupButton } from "./_components/NewBackupButton";
import { JobsCard } from "./_components/JobsCard";
import { BackupLockCard } from "./_components/lock/BackupLockCard";
import { BackupsTable } from "./_components/BackupsTable";
import { ScheduleForm } from "./_components/ScheduleForm";
import { backupRows } from "./_lib/backup-rows";
import { lastGoodText } from "./_lib/last-good-text";
import { nextRunText } from "./_lib/next-run-text";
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
  const rows = backupRows(backups, schedule?.isEnabled ? splitSurplusBackups(backups, schedule.maxBackups).keptWholeId : null);
  const notices = (await Promise.all([loadBackupNotices(ctx, { onBackupPage: true }).catch(() => []), loadSystemNotices(ctx).catch(() => [])])).flat();
  const jobRows = await loadJobStatuses(ctx).catch(() => []);
  return (
    <>
      <PageHead
        title="Backup and restore"
        subtitle="A workspace backup holds every record, template, setting and stored file in this workspace"
        actions={
          <>
            {oakcloudImportEnabled() ? (
              <ButtonLink href="/setup/backup/import" variant="default" icon="upload">Upload backup file</ButtonLink>
            ) : (
              <DeferredControl label="Upload backup file" icon="upload" />
            )}
            <NewBackupButton />
          </>
        }
      />
      <SystemNoticeStrip notices={notices} workspaceId={ctx.workspaceId} />
      <div className="grid min-300">
        <BackupLockCard status={lock} />
        <Card
          title="Scheduled backups"
          subtitle={lastGoodText(backups) + " " + nextRunText(schedule?.isEnabled ?? false, schedule?.nextRunAt ?? null)}
          actions={schedule?.isEnabled ? undefined : <Pill tone="amber">No scheduled backups</Pill>}
        >
          <ScheduleForm initial={scheduleFormValues(schedule)} />
        </Card>
        <Card title="SharePoint copy" subtitle="Copying backups to SharePoint comes after launch">
          <div className="deferred-block">
            <DeferredControl label="Restore from SharePoint" size="sm" />
          </div>
        </Card>
      </div>
      <JobsCard rows={jobRows} />
      <section className="card">
        <BackupsTable rows={rows} />
      </section>
    </>
  );
}
