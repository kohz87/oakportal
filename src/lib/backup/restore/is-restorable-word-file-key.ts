import { collectGeneratedAssets } from "@/server/migration-import/template-files/collect-generated-assets";
import { isGeneratedAssetKey } from "@/server/migration-import/template-files/is-generated-asset-key";
import { isTemplateAssetKey } from "@/server/migration-import/template-files/is-template-asset-key";

// A Word file in a backup may go back only to a template folder of this workspace, or to the own folder of a generated document that this
// same backup restores, and only when that document's record names this key.
export function isRestorableWordFileKey(workspaceId: string, key: string, generatedDocuments: readonly { id?: unknown; metadata?: unknown }[]): boolean {
  if (isTemplateAssetKey(workspaceId, key)) return true;
  return generatedDocuments.some(
    (row) => typeof row.id === "string" && collectGeneratedAssets(row.id, row.metadata).some((asset) => asset.storageKey === key && isGeneratedAssetKey(workspaceId, row.id as string, key)),
  );
}
