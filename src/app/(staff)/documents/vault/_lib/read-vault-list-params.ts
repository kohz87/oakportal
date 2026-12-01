import { DocumentCategory } from "@/generated/prisma/enums";
import { VAULT_FOLDERS, VAULT_OTHER_FOLDER } from "@/server/vault/vault-folder-map";
import { firstParam } from "@/lib/url/first-param";
import { readSort } from "@/lib/sort/read-sort";
import type { SortState } from "@/lib/sort/sort-types";
import { VAULT_SORT_KEYS } from "@/server/vault/vault-sort-keys";
import { STATUS_FILTER_KEYS, type StatusFilterKey } from "@/server/vault/vault-status-groups";

export type VaultView = "queue" | "folders" | "search";

export interface VaultListParams {
  view: VaultView;
  status: StatusFilterKey;
  category: string;
  companyId: string;
  q: string;
  /** The folder (one of the mockup's seven, or Other) open in the Client folders view. */
  folder: string;
  /** The column the queue is sorted on (?sort=&dir=), or none for the newest first. Every link keeps it. */
  sort?: SortState;
}

type SearchParams = Record<string, string | string[] | undefined>;

// Reads the vault list filters from the URL. Unknown values fall back to the defaults.
export function readVaultListParams(params: SearchParams): VaultListParams {
  const viewText = firstParam(params.view);
  const view: VaultView = viewText === "search" || viewText === "folders" ? viewText : "queue";
  const folderText = firstParam(params.folder);
  const folder = ([...VAULT_FOLDERS, VAULT_OTHER_FOLDER] as string[]).find((value) => value === folderText) ?? "";
  const statusText = firstParam(params.status);
  const status = STATUS_FILTER_KEYS.find((key) => key === statusText) ?? "all";
  const categoryText = firstParam(params.category);
  const category = (Object.values(DocumentCategory) as string[]).find((value) => value === categoryText) ?? "";
  const sort = readSort(params, VAULT_SORT_KEYS);
  return {
    ...(sort ? { sort } : {}),
    view,
    status,
    category,
    companyId: (firstParam(params.companyId) ?? "").trim().slice(0, 64),
    q: (firstParam(params.q) ?? "").trim().slice(0, 200),
    folder,
  };
}
