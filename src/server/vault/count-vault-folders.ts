import { VAULT_FOLDERS, VAULT_OTHER_FOLDER, type VaultFolderKey } from "./vault-folder-map";
import { vaultFolderOf } from "./vault-folder-of";

export interface VaultFolderCount {
  folder: VaultFolderKey;
  count: number;
}

// One group of the grouped count query: how many documents share a category and document type.
export interface VaultFolderGroup {
  category: string | null;
  documentType: string;
  count: number;
}

// The folders in the mockup's order with how many documents each holds. "Other" is added only when it holds something.
export function countVaultFolders(groups: readonly VaultFolderGroup[]): VaultFolderCount[] {
  const counts = new Map<VaultFolderKey, number>();
  for (const group of groups) {
    const folder = vaultFolderOf(group);
    counts.set(folder, (counts.get(folder) ?? 0) + group.count);
  }
  const other = counts.get(VAULT_OTHER_FOLDER) ?? 0;
  const rows: VaultFolderCount[] = VAULT_FOLDERS.map((folder) => ({ folder, count: counts.get(folder) ?? 0 }));
  return other > 0 ? [...rows, { folder: VAULT_OTHER_FOLDER, count: other }] : rows;
}
