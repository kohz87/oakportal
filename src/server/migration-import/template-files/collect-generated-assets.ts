import type { TemplateAssetRef } from "./template-file-types";

const SHA256 = /^[a-f0-9]{64}$/;

// The Word file a generated document's record points at (metadata.oakDocGenerated, as Oakcloud wrote it), tied to the document so the
// file can only be restored into that document's own folder. A record that is not a valid reference gives nothing.
export function collectGeneratedAssets(documentId: string, metadata: unknown): TemplateAssetRef[] {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return [];
  const record = (metadata as { oakDocGenerated?: unknown }).oakDocGenerated;
  if (typeof record !== "object" || record === null || Array.isArray(record)) return [];
  const { storageKey, sha256, fileSize } = record as Record<string, unknown>;
  if (typeof storageKey !== "string" || typeof sha256 !== "string" || !SHA256.test(sha256.toLowerCase())) return [];
  const size = typeof fileSize === "number" && Number.isInteger(fileSize) && fileSize >= 0 ? fileSize : null;
  return [{ storageKey, sha256: sha256.toLowerCase(), size, documentId }];
}
