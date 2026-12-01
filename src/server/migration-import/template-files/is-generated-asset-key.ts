import { isPlainAssetKey } from "./is-plain-asset-key";

// A generated document's Word file may only live in that document's own folder in its own workspace
// ("<workspace>/generated-documents/<document id>/oakdoc/<name>.docx"), so a crafted record cannot write anywhere else.
export function isGeneratedAssetKey(workspaceId: string, documentId: string, key: string): boolean {
  if (!isPlainAssetKey(key) || documentId === "" || documentId.includes("/")) return false;
  const folder = workspaceId + "/generated-documents/" + documentId + "/oakdoc/";
  return key.startsWith(folder) && key.endsWith(".docx") && !key.slice(folder.length).includes("/");
}
