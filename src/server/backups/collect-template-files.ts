import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { templateFileEntryName } from "@/lib/backup/template-file-entry-name";
import { sha256Hex } from "@/server/migration-import/oakcloud-backup/sha256-hex";
import { collectTemplateAssets } from "@/server/migration-import/template-files/collect-template-assets";
import { isGeneratedAssetKey } from "@/server/migration-import/template-files/is-generated-asset-key";
import type { TemplateAssetRef } from "@/server/migration-import/template-files/template-file-types";
import { isTemplateAssetKey } from "@/server/migration-import/template-files/is-template-asset-key";
import type { CollectedTemplateFiles, LeftOutTemplateFile, PackedTemplateFile } from "./packed-template-file";

// The Word template files that the given template and partial records point at, and the Word files of generated documents (each tied to its own document), read from storage. Templates have no stored-file row,
// so without this a backup would lose them. A file that is not on disk, or whose bytes differ from its record, is left out and listed
// (only its key, never its content), the way a stored file missing on disk is.
export async function collectTemplateFiles(workspaceId: string, contentJsons: readonly unknown[], generatedAssets: readonly TemplateAssetRef[] = []): Promise<CollectedTemplateFiles> {
  const provider = getStorageProvider();
  const packed = new Map<string, PackedTemplateFile>();
  const leftOut = new Map<string, LeftOutTemplateFile>();
  const assets = [...contentJsons.flatMap((json) => collectTemplateAssets(json)), ...generatedAssets];
  {
    for (const asset of assets) {
      const allowed = asset.documentId === undefined ? isTemplateAssetKey(workspaceId, asset.storageKey) : isGeneratedAssetKey(workspaceId, asset.documentId, asset.storageKey);
      if (packed.has(asset.storageKey) || leftOut.has(asset.storageKey) || !allowed) continue;
      const bytes = (await provider.exists(asset.storageKey)) ? await provider.get(asset.storageKey).catch(() => null) : null;
      if (bytes === null) {
        leftOut.set(asset.storageKey, { key: asset.storageKey, reason: "missing" });
      } else if (sha256Hex(bytes) !== asset.sha256 || (asset.size !== null && bytes.byteLength !== asset.size)) {
        leftOut.set(asset.storageKey, { key: asset.storageKey, reason: "changed" });
      } else {
        packed.set(asset.storageKey, { key: asset.storageKey, sizeBytes: bytes.byteLength, sha256: asset.sha256, entry: templateFileEntryName(asset.storageKey), bytes });
      }
    }
  }
  return { packed: [...packed.values()], leftOut: [...leftOut.values()] };
}
