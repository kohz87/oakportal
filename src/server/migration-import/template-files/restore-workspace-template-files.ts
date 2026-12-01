import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import type { SourceFilesPort } from "../../../../scripts/migration/migrate/source/source-port";
import { copyTemplateAssets } from "./copy-template-assets";
import type { TemplateFileCounts } from "./template-file-types";

// Puts back the missing template files of one workspace that is already in Oakportal. The templates and partials in the database say
// which files are needed; the backup only supplies bytes. No database row is written.
export async function restoreWorkspaceTemplateFiles(workspaceId: string, files: SourceFilesPort): Promise<TemplateFileCounts> {
  const [templates, partials] = await Promise.all([
    db.documentTemplate.findMany({ where: { workspaceId }, select: { contentJson: true } }),
    db.templatePartial.findMany({ where: { workspaceId }, select: { contentJson: true } }),
  ]);
  return copyTemplateAssets({
    contentJsons: [...templates, ...partials].map((row) => row.contentJson),
    workspaceId,
    files,
    provider: getStorageProvider(),
    dryRun: false,
  });
}
