import type { VaultFolderGroup } from "./count-vault-folders";
import type { VaultFolderKey } from "./vault-folder-map";
import { vaultFolderOf } from "./vault-folder-of";

export interface VaultFolderMatch {
  category: string | null;
  documentType: string;
}

// The (category, document type) pairs that file into one folder: the filter that lists that folder's documents.
export function folderMatchOf(groups: readonly VaultFolderGroup[], folder: VaultFolderKey): VaultFolderMatch[] {
  return groups.filter((group) => vaultFolderOf(group) === folder).map((group) => ({ category: group.category, documentType: group.documentType }));
}
