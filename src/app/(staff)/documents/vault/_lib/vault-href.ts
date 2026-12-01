import type { VaultListParams } from "./read-vault-list-params";

// The vault list address for these filters, with the defaults left out. Overrides replace single fields.
export function buildVaultHref(params: VaultListParams, overrides: Partial<VaultListParams> = {}): string {
  const merged = { ...params, ...overrides };
  const search = new URLSearchParams();
  if (merged.view !== "queue") search.set("view", merged.view);
  if (merged.status !== "all") search.set("status", merged.status);
  if (merged.category) search.set("category", merged.category);
  if (merged.companyId) search.set("companyId", merged.companyId);
  if (merged.q) search.set("q", merged.q);
  if (merged.folder) search.set("folder", merged.folder);
  if (merged.sort) {
    search.set("sort", merged.sort.key);
    if (merged.sort.dir === "desc") search.set("dir", "desc");
  }
  const query = search.toString();
  return "/documents/vault" + (query ? "?" + query : "");
}
