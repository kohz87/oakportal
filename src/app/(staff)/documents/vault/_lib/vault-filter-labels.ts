import type { SelectOption } from "@/components/ui";
import { optionLabel } from "../../../_shared/option-label";
import type { VaultListParams } from "./read-vault-list-params";
import { VAULT_TILES } from "./vault-tiles";

// The status tile, category and company that narrow the vault list, in plain words, for an empty list to name.
export function vaultFilterLabels(params: VaultListParams, companies: SelectOption[], categories: SelectOption[]): string[] {
  const tile = VAULT_TILES.find((item) => item.key === params.status);
  return [
    ...(params.status !== "all" && tile ? ["Status: " + tile.label] : []),
    ...(params.category ? ["Category: " + optionLabel(categories, params.category)] : []),
    ...(params.companyId ? [optionLabel(companies, params.companyId)] : []),
  ];
}
