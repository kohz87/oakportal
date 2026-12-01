import type { TemplateAssetRef } from "./template-file-types";

// What makes one restore entry: the file's key and, for a generated document's file, the document it belongs to. Two documents naming the
// same key are two entries (each is checked against its own folder), not one.
export function entryKey(asset: TemplateAssetRef): string {
  return (asset.documentId ?? "") + "|" + asset.storageKey;
}
