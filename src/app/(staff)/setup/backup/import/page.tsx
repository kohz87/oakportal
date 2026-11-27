import type { Metadata } from "next";
import { ButtonLink, Card, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { assertOakcloudImportAccess } from "@/server/migration-import/access/assert-oakcloud-import-access";
import { oakcloudImportEnabled } from "@/server/migration-import/access/oakcloud-import-enabled";
import { latestImportRecord } from "@/server/migration-import/record/latest-import-record";
import { toImportView } from "@/server/migration-import/record/to-import-view";
import { listStagedOakbackups } from "@/server/migration-import/staged/list-staged-oakbackups";
import { GRID_MIN_300 } from "../_lib/grid-min-style";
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
      breadcrumb="Setup · Backup"
      title="Import from Oakcloud"
      subtitle="Every workspace in an Oakcloud backup is brought across. A preview comes first and writes nothing."
      actions={<ButtonLink href="/setup/backup" variant="default">Back to backups</ButtonLink>}
    />
  );
  if (!oakcloudImportEnabled()) {
    return (
      <>
        {heading}
        <EmptyState title="The Oakcloud import is switched off" description="It was turned off on this server with OAKCLOUD_IMPORT_ENABLED=false." />
      </>
    );
  }
  try {
    await assertOakcloudImportAccess(ctx);
  } catch (err) {
    if (err instanceof PermissionError) return <EmptyState title="You cannot import backups." />;
    throw err;
  }
  const [latest, staged] = await Promise.all([latestImportRecord(), listStagedOakbackups(ctx)]);
  const view = latest ? toImportView(latest) : null;
  return (
    <>
      {heading}
      <div className="grid" style={GRID_MIN_300}>
        <Card title="Upload a backup" subtitle="Streams to this server, up to the import limit.">
          <ImportUploadForm />
        </Card>
        <Card title="Use a file already on the server" subtitle="Copy a large file into the imports folder by hand, then pick it.">
          <StagedFilesList files={staged} />
        </Card>
      </div>
      {view ? <ImportRecordCard view={view} /> : <EmptyState title="No backup uploaded yet" />}
      {view ? <ImportReportSection view={view} /> : null}
    </>
  );
}
