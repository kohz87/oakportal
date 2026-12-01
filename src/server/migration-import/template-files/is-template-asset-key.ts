import { assertSafeKey } from "@/lib/storage/assert-safe-key";

// A template file may only live in its own workspace's template folders, so a damaged or crafted record cannot write anywhere else.
// Absolute paths, "..", backslashes, NUL and percent-encoded characters (such as %2e%2e) are refused.
export function isTemplateAssetKey(workspaceId: string, key: string): boolean {
  try {
    assertSafeKey(key);
  } catch {
    return false;
  }
  if (key.includes("%") || key.split("/").some((part) => part === "" || part === ".")) return false;
  return key.startsWith(workspaceId + "/templates/oakdoc/") || key.startsWith(workspaceId + "/template-partials/");
}
