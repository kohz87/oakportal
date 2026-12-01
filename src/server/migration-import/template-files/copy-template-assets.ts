import type { StorageProvider } from "@/lib/storage/types";
import type { SourceFilesPort } from "../../../../scripts/migration/migrate/source/source-port";
import { collectTemplateAssets } from "./collect-template-assets";
import { copyTemplateAsset } from "./copy-template-asset";
import type { TemplateAssetRef, TemplateFileCounts } from "./template-file-types";

// Copies every Word file the given contentJson values point at (each key once) and counts what happened. Used by the import and by the restore.
export async function copyTemplateAssets(input: {
  contentJsons: readonly unknown[];
  workspaceId: string;
  files: SourceFilesPort | null;
  provider: StorageProvider;
  dryRun: boolean;
}): Promise<TemplateFileCounts> {
  const byKey = new Map<string, TemplateAssetRef>();
  for (const json of input.contentJsons) {
    for (const asset of collectTemplateAssets(json)) {
      const earlier = byKey.get(asset.storageKey);
      if (earlier === undefined || (earlier.size === null && asset.size !== null)) byKey.set(asset.storageKey, asset);
    }
  }
  const counts: TemplateFileCounts = { found: byKey.size, copied: 0, present: 0, differs: 0, missing: 0, tooLarge: 0, mismatch: 0, refused: 0 };
  for (const asset of byKey.values()) {
    counts[await copyTemplateAsset({ asset, workspaceId: input.workspaceId, files: input.files, provider: input.provider, dryRun: input.dryRun })] += 1;
  }
  return counts;
}
