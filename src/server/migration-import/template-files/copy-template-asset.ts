import { MAX_STORED_FILE_BYTES } from "@/lib/storage/store-file-schema";
import type { StorageProvider } from "@/lib/storage/types";
import type { SourceFilesPort } from "../../../../scripts/migration/migrate/source/source-port";
import { sha256Hex } from "../oakcloud-backup/sha256-hex";
import { isGeneratedAssetKey } from "./is-generated-asset-key";
import { isTemplateAssetKey } from "./is-template-asset-key";
import type { TemplateAssetOutcome, TemplateAssetRef } from "./template-file-types";

// Puts one template file (or a generated document's Word file) in storage at exactly the key its record names. A file already there is never replaced: it is hashed and
// reported as the same (present) or different (differs). The bytes to copy must match the recorded SHA-256 (and size, when the record
// has one) or nothing is written. The write is an exclusive create, so a file that appears meanwhile is not overwritten.
// A source that can list a file's size and hash up front (a backup) is checked before the bytes are read, and its own check on read
// stands in for hashing again. dryRun reads and checks but writes nothing.
export async function copyTemplateAsset(input: {
  asset: TemplateAssetRef;
  workspaceId: string;
  files: SourceFilesPort | null;
  provider: StorageProvider;
  dryRun: boolean;
}): Promise<TemplateAssetOutcome> {
  const { asset, provider, files } = input;
  const allowed = asset.documentId === undefined ? isTemplateAssetKey(input.workspaceId, asset.storageKey) : isGeneratedAssetKey(input.workspaceId, asset.documentId, asset.storageKey);
  if (!allowed) return "refused";
  if (await provider.exists(asset.storageKey)) {
    const stored = await provider.get(asset.storageKey).catch(() => null);
    const same = stored !== null && sha256Hex(stored) === asset.sha256 && (asset.size === null || stored.byteLength === asset.size);
    return same ? "present" : "differs";
  }
  if (files === null) return "missing";
  const listed = files.inspectFile?.(asset.storageKey);
  if (listed === null) return "missing";
  if (listed !== undefined) {
    if (listed.size > MAX_STORED_FILE_BYTES) return "tooLarge";
    if (listed.sha256 !== asset.sha256 || (asset.size !== null && listed.size !== asset.size)) return "mismatch";
  }
  let bytes: Uint8Array | null;
  try {
    bytes = await files.readFile(asset.storageKey, MAX_STORED_FILE_BYTES);
  } catch {
    // The backup holds the file but it is damaged (wrong size or checksum inside the backup).
    return "mismatch";
  }
  if (bytes === null) return "missing";
  if (listed === undefined && (sha256Hex(bytes) !== asset.sha256 || (asset.size !== null && bytes.byteLength !== asset.size))) return "mismatch";
  if (input.dryRun) return "copied";
  return (await provider.putNew(asset.storageKey, bytes)) ? "copied" : "present";
}
