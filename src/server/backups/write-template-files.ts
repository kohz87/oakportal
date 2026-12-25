import type { ArchiveWriter } from "@/lib/backup/archive-writer";
import type { BackupManifest } from "@/lib/backup/manifest-schema";
import { templateFileEntryName } from "@/lib/backup/template-file-entry-name";
import { openCheckedFile } from "@/lib/storage/open-checked-file";
import { readHandle } from "@/lib/storage/read-handle";
import { isGeneratedAssetKey } from "@/server/migration-import/template-files/is-generated-asset-key";
import { isTemplateAssetKey } from "@/server/migration-import/template-files/is-template-asset-key";
import type { TemplateAssetRef } from "@/server/migration-import/template-files/template-file-types";
import { unusableFileReason } from "./unusable-file-reason";

// Adds the Word files that template, partial and generated document records point at (a generated document's file only from its own
// folder). They have no stored-file row, so without this a backup would lose them. A file that is not on disk, or whose bytes differ
// from its record, is left out and listed (only its key, never its content), the way a stored file is.
export async function writeTemplateFiles(
  archive: ArchiveWriter,
  workspaceId: string,
  assets: readonly TemplateAssetRef[],
): Promise<Pick<BackupManifest, "templateFiles" | "missingTemplateFiles">> {
  const templateFiles: BackupManifest["templateFiles"] = [];
  const missingTemplateFiles: BackupManifest["missingTemplateFiles"] = [];
  const seen = new Set<string>();
  for (const asset of assets) {
    const key = asset.storageKey;
    const allowed = asset.documentId === undefined ? isTemplateAssetKey(workspaceId, key) : isGeneratedAssetKey(workspaceId, asset.documentId, key);
    if (!allowed || seen.has(key)) continue;
    seen.add(key);
    const checked = await openCheckedFile(key, asset.sha256).catch((err: unknown) => unusableFileReason(err));
    if (typeof checked === "string") {
      missingTemplateFiles.push({ key, reason: checked === "missing" ? "missing" : "changed" });
      continue;
    }
    const entry = templateFileEntryName(key);
    try {
      await archive.add(entry, checked.sizeBytes, readHandle(checked.handle));
    } finally {
      await checked.handle.close();
    }
    templateFiles.push({ key, sizeBytes: checked.sizeBytes, sha256: asset.sha256, entry });
  }
  return { templateFiles, missingTemplateFiles };
}
