import { isPlainAssetKey } from "./is-plain-asset-key";

// A template file may only live in its own workspace's template folders, so a damaged or crafted record cannot write anywhere else.
// Absolute paths, "..", backslashes, NUL and percent-encoded characters (such as %2e%2e) are refused.
export function isTemplateAssetKey(workspaceId: string, key: string): boolean {
  if (!isPlainAssetKey(key)) return false;
  return key.startsWith(workspaceId + "/templates/oakdoc/") || key.startsWith(workspaceId + "/template-partials/");
}
