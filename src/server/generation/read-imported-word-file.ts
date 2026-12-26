import { noneIfMissing } from "@/lib/storage/none-if-missing";
import { createHash } from "node:crypto";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { isGeneratedAssetKey } from "@/server/migration-import/template-files/is-generated-asset-key";
import { collectGeneratedAssets } from "@/server/migration-import/template-files/collect-generated-assets";

// The Word file an Oakcloud generated document was imported with (metadata.oakDocGenerated), read from the document's own folder in
// storage and used only when it matches the recorded checksum and size. Null when there is no such record or file, or it is not the
// recorded one. A read the disk refuses stops.
export async function readImportedWordFile(doc: { id: string; workspaceId: string; metadata: unknown }): Promise<Uint8Array | null> {
  const [asset] = collectGeneratedAssets(doc.id, doc.metadata);
  if (!asset || !isGeneratedAssetKey(doc.workspaceId, doc.id, asset.storageKey)) return null;
  const bytes = await getStorageProvider().get(asset.storageKey).catch(noneIfMissing);
  if (!bytes || createHash("sha256").update(bytes).digest("hex") !== asset.sha256) return null;
  return asset.size === null || bytes.byteLength === asset.size ? bytes : null;
}
