import type { ArchiveWriter } from "@/lib/backup/archive-writer";
import { MANIFEST_ENTRY } from "@/lib/backup/backup-format";
import { buildManifest } from "@/lib/backup/build-manifest";
import { encodeJsonBytes } from "@/lib/backup/encode-json-bytes";
import type { BackupManifest } from "@/lib/backup/manifest-schema";
import type { Ctx } from "@/lib/ctx/types";
import { writeModelRows } from "./write-model-rows";
import { writeStoredFiles } from "./write-stored-files";
import { writeTemplateFiles } from "./write-template-files";

export interface WrittenArchive {
  manifest: BackupManifest;
  dataBytes: number;
  fileBytes: number;
}

// Writes everything a backup of one workspace holds: one NDJSON entry per model, the stored files, the Word template files, and the
// manifest. The manifest goes last (it was first until 25 Dec 2026), because it says which files were left out; readers take any order.
export async function writeWorkspaceArchive(ctx: Ctx, archive: ArchiveWriter, options: { createdAt: Date; schemaMigration: string | null }): Promise<WrittenArchive> {
  const { models, dataBytes, storedFiles, wordFiles } = await writeModelRows(ctx, archive);
  const stored = await writeStoredFiles(archive, storedFiles);
  const templates = await writeTemplateFiles(archive, ctx.workspaceId, wordFiles);
  const manifest = buildManifest({ workspaceId: ctx.workspaceId, ...options, models, ...stored, ...templates });
  const bytes = encodeJsonBytes(manifest);
  await archive.add(MANIFEST_ENTRY, bytes.byteLength, [bytes]);
  const fileBytes = [...manifest.files, ...manifest.templateFiles].reduce((sum, file) => sum + file.sizeBytes, 0);
  return { manifest, dataBytes, fileBytes };
}
