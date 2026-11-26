import type { Metadata } from "next";
import { Card, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { getBackupSchedule } from "@/server/backups/get-backup-schedule";
import { listWorkspaceBackups } from "@/server/backups/list-workspace-backups";
import { NewBackupButton } from "./_components/NewBackupButton";
import { BackupsTable } from "./_components/BackupsTable";
import { RestorePreviewPanel } from "./_components/RestorePreviewPanel";
import { ScheduleForm } from "./_components/ScheduleForm";
import { backupRows } from "./_lib/backup-rows";
import { GRID_MIN_300 } from "./_lib/grid-min-style";
import { nextRunText } from "./_lib/next-run-text";
import { restoreOptions } from "./_lib/restore-options";
import { scheduleFormValues } from "./_lib/schedule-form-values";

export const metadata: Metadata = { title: "Backup and restore · Oakportal" };

// Workspace backups: make and download them, a schedule, a restore preview, and the list.
export default async function Page() {
  const ctx = await requireCtx();
  let backups: Awaited<ReturnType<typeof listWorkspaceBackups>>;
  let schedule: Awaited<ReturnType<typeof getBackupSchedule>>;
  try {
    [backups, schedule] = await Promise.all([listWorkspaceBackups(ctx), getBackupSchedule(ctx)]);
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
        actions={<NewBackupButton />}
      />
      <div className="grid" style={GRID_MIN_300}>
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
