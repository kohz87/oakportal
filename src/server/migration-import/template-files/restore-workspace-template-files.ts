import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import type { SourceFilesPort } from "../../../../scripts/migration/migrate/source/source-port";
import { SCOPE_CHANGED } from "@/lib/audit/scope-changed";
import { collectAgreementAssets } from "./collect-agreement-assets";
import { collectGeneratedAssets } from "./collect-generated-assets";
import { collectReplacedCopyAssets } from "./collect-replaced-copy-assets";
import { copyTemplateAssets } from "./copy-template-assets";
import type { WordFileCounts } from "./template-file-types";

// Versions pile up, so those without a Word file are not read.
const WORD_ONLY = { OR: ["oakDoc", "oakDocPartials"].map((name) => ({ contentJson: { path: [name], not: Prisma.AnyNull } })) };

// Puts back the missing Word files of one workspace that is already in Oakportal: the files of its templates and partials, and the files
// of its generated documents. A file only an older version names counts too, because restoring that version needs it, and so does one only an agreement names, or named before other wording took its place. The records in the database say which files are needed; the backup only supplies bytes. No database row
// is written, an existing file is never replaced, and a generated document's file can only go into that document's own folder.
export async function restoreWorkspaceTemplateFiles(workspaceId: string, files: SourceFilesPort): Promise<WordFileCounts> {
  const [templates, partials, templateVersions, partialVersions, copies, replaced, documents] = await Promise.all([
    db.documentTemplate.findMany({ where: { workspaceId }, select: { contentJson: true } }),
    db.templatePartial.findMany({ where: { workspaceId }, select: { contentJson: true } }),
    db.documentTemplateVersion.findMany({ where: { workspaceId, ...WORD_ONLY }, select: { contentJson: true } }),
    db.templatePartialVersion.findMany({ where: { workspaceId, ...WORD_ONLY }, select: { contentJson: true } }),
    db.serviceAgreementItem.findMany({ where: { workspaceId, partialContentSnapshot: { contains: "data-oakdoc-sow" } }, select: { partialContentSnapshot: true } }),
    db.auditLog.findMany({ where: { workspaceId, action: SCOPE_CHANGED }, select: { action: true, before: true } }),
    db.generatedDocument.findMany({ where: { workspaceId, metadata: { path: ["documentEngine"], equals: "OAKDOC" } }, select: { id: true, metadata: true } }),
  ]);
  const provider = getStorageProvider();
  return {
    templates: await copyTemplateAssets({ contentJsons: [...templates, ...partials, ...templateVersions, ...partialVersions].map((row) => row.contentJson), extraAssets: [...copies.flatMap((row) => collectAgreementAssets(row.partialContentSnapshot)), ...replaced.flatMap(collectReplacedCopyAssets)], workspaceId, files, provider, dryRun: false }),
    generated: await copyTemplateAssets({
      contentJsons: [],
      extraAssets: documents.flatMap((row) => collectGeneratedAssets(row.id, row.metadata)),
      workspaceId,
      files,
      provider,
      dryRun: false,
    }),
  };
}
