import type { Metadata } from "next";
import { Card, EmptyState, PageHead } from "@/components/ui";
import { BackLink } from "@/components/ui/BackLink";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { assertOakcloudImportAccess } from "@/server/migration-import/access/assert-oakcloud-import-access";
import { oakcloudImportEnabled } from "@/server/migration-import/access/oakcloud-import-enabled";
import { latestImportRecord } from "@/server/migration-import/record/latest-import-record";
import { switchableBackupWorkspaces } from "@/server/migration-import/template-files/switchable-backup-workspaces";
import { toImportView } from "@/server/migration-import/record/to-import-view";
import { listStagedOakbackups } from "@/server/migration-import/staged/list-staged-oakbackups";
import { ImportRecordCard } from "./_components/ImportRecordCard";
import { ImportReportSection } from "./_components/report/ImportReportSection";
import { ImportUploadForm } from "./_components/ImportUploadForm";
import { StagedFilesList } from "./_components/StagedFilesList";

export const metadata: Metadata = { title: "Import from Oakcloud · Oakportal" };

// Setup > Backup > Import from Oakcloud. Upload or pick a backup, preview it, then import every workspace in it.
export default async function Page() {
  const ctx = await requireCtx();
  const heading = (
    <PageHead
      back="/setup/backup"
      title="Import from Oakcloud"
      subtitle="Every workspace in an Oakcloud backup is brought across. A preview comes first and writes nothing."
    />
  );
  if (!oakcloudImportEnabled()) {
    return (
      <>
        {heading}
        <EmptyState title="The Oakcloud import is switched off" description="Whoever runs this server has turned it off. Ask them to switch it back on if you need it." />
      </>
    );
  }
  try {
    await assertOakcloudImportAccess(ctx);
  } catch (err) {
    if (err instanceof PermissionError) return <EmptyState title="You cannot import backups." action={<BackLink fallback="/setup/backup" />} />;
    throw err;
  }
  const [latest, staged] = await Promise.all([latestImportRecord(), listStagedOakbackups(ctx)]);
  const view = latest ? toImportView(latest) : null;
  // Names only for backup workspaces the viewer can switch to.
  const switchTo = view ? await switchableBackupWorkspaces(ctx.userId, view.backupWorkspaceIds) : [];
  return (
    <>
      {heading}
      <div className="grid min-300">
        <Card title="Upload a backup" subtitle="Streams to this server, up to the import limit.">
          <ImportUploadForm />
        </Card>
        <Card title="Use a file already on the server" subtitle="Copy a large file into the imports folder by hand, then pick it.">
          <StagedFilesList files={staged} />
        </Card>
      </div>
      {view ? <ImportRecordCard view={view} switchTo={switchTo} /> : <EmptyState title="No backup uploaded yet" />}
      {view ? <ImportReportSection view={view} /> : null}
    </>
  );
}
