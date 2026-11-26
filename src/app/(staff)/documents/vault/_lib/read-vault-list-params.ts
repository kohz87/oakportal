import { DocumentCategory } from "@/generated/prisma/enums";
import { firstParam } from "@/lib/url/first-param";
import { STATUS_FILTER_KEYS, type StatusFilterKey } from "@/server/vault/vault-status-groups";

export type VaultView = "queue" | "search";

export interface VaultListParams {
  view: VaultView;
  status: StatusFilterKey;
  category: string;
  companyId: string;
  q: string;
}

type SearchParams = Record<string, string | string[] | undefined>;

// Reads the vault list filters from the URL. Unknown values fall back to the defaults.
export function readVaultListParams(params: SearchParams): VaultListParams {
  const view: VaultView = firstParam(params.view) === "search" ? "search" : "queue";
  const statusText = firstParam(params.status);
  const status = STATUS_FILTER_KEYS.find((key) => key === statusText) ?? "all";
  const categoryText = firstParam(params.category);
  const category = (Object.values(DocumentCategory) as string[]).find((value) => value === categoryText) ?? "";
  return {
    view,
    status,
    category,
    companyId: (firstParam(params.companyId) ?? "").trim().slice(0, 64),
    q: (firstParam(params.q) ?? "").trim().slice(0, 200),
  };
}
